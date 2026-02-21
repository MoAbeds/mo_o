import "@testing-library/jest-dom";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

// Placeholder for MSW request handlers
export const handlers = [];

export const server = setupServer(...handlers);

beforeAll(() => {
  // Set test environment variables
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test-key";
  process.env.TEST_MOD = "true";

  server.listen({ onUnhandledRequest: "bypass" });
});

afterEach(() => {
  server.resetHandlers();
  // Clear any IndexedDB stores mock if needed during component render
  if (typeof window !== "undefined" && window.indexedDB) {
    // window.indexedDB.databases().then(dbs => dbs.forEach(db => window.indexedDB.deleteDatabase(db.name))); // Requires modern browser APIs
  }
});

afterAll(() => {
  server.close();
});
