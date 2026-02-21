import { openDB, DBSchema, IDBPDatabase } from "idb";

interface ApexLocalDB extends DBSchema {
  tasks: {
    key: string;
    value: any; // Simplified payload
    indexes: { "by-updated": number };
  };
  notes: {
    key: string;
    value: any;
    indexes: { "by-updated": number };
  };
  sync_queue: {
    key: number;
    value: {
      id?: number;
      table: "tasks" | "notes" | "contacts" | "deals";
      action: "INSERT" | "UPDATE" | "DELETE";
      payload: any;
      entity_id: string; // The UUID of the record
      created_at: number;
      retry_count: number;
      last_error?: string;
    };
    indexes: { "by-created": number };
  };
}

const DB_NAME = "apex-local-db";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<ApexLocalDB>> | null = null;

export async function getDB() {
  if (typeof window === "undefined") return null; // Only run in browser

  if (!dbPromise) {
    dbPromise = openDB<ApexLocalDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Feature tables cache
        if (!db.objectStoreNames.contains("tasks")) {
          const store = db.createObjectStore("tasks", { keyPath: "id" });
          store.createIndex("by-updated", "updated_at");
        }
        if (!db.objectStoreNames.contains("notes")) {
          const store = db.createObjectStore("notes", { keyPath: "id" });
          store.createIndex("by-updated", "updated_at");
        }

        // Background sync queue
        if (!db.objectStoreNames.contains("sync_queue")) {
          const store = db.createObjectStore("sync_queue", {
            keyPath: "id",
            autoIncrement: true,
          });
          store.createIndex("by-created", "created_at");
        }
      },
    });
  }
  return dbPromise;
}

// Caching Helpers
export async function cacheEntity(table: "tasks" | "notes", data: any | any[]) {
  const db = await getDB();
  if (!db) return;

  const tx = db.transaction(table, "readwrite");
  const store = tx.objectStore(table);

  // Support single objects and arrays
  const items = Array.isArray(data) ? data : [data];

  for (const item of items) {
    // Only safely try putting an item with an ID
    if (item && item.id) {
      await store.put(item);
    }
  }

  await tx.done;
}

export async function getCachedEntity(table: "tasks" | "notes", id: string) {
  const db = await getDB();
  if (!db) return null;
  return db.get(table, id);
}

export async function getAllCachedEntities(table: "tasks" | "notes") {
  const db = await getDB();
  if (!db) return [];
  return db.getAllFromIndex(table, "by-updated");
}

export async function clearCache(table: "tasks" | "notes") {
  const db = await getDB();
  if (!db) return;
  return db.clear(table);
}
