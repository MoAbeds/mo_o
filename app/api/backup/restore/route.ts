import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import JSZip from "jszip";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// POST /api/backup/restore
// Expects an uploaded zip `file` and a `mode` string ('merge' or 'replace')
export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return new NextResponse("Unauthorized", { status: 401 });

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const mode = formData.get("mode") as string;

    if (!file || !mode) {
      return NextResponse.json(
        { error: "Missing uploaded zip file or recovery mode." },
        { status: 400 },
      );
    }

    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);

    // Optional safety: Verify manifest
    const manifestStr = await zip.file("manifest.json")?.async("string");
    if (!manifestStr) {
      return NextResponse.json(
        { error: "Invalid backup format: missing manifest.json" },
        { status: 400 },
      );
    }

    const summary: Record<string, number> = {};

    for (const [filename, fileObj] of Object.entries(zip.files)) {
      if (filename.endsWith(".csv")) {
        const tableName = filename.replace(".csv", "");

        // Security Check: Only allow restoring core recognized tables
        if (
          [
            "contacts",
            "deals",
            "tasks",
            "expenses",
            "invoices",
            "note_pages",
            "note_tags",
          ].includes(tableName)
        ) {
          const csvContent = await fileObj.async("string");
          const records = parseCsv(csvContent);

          if (records.length > 0) {
            // Force the security boundaries
            const safeRecords = records.map((r: any) => ({
              ...r,
              user_id: user.id,
            }));

            if (mode === "replace") {
              // Extremely destructive natively!
              await supabase.from(tableName).delete().eq("user_id", user.id);
            }

            // Chunk insertion to prevent payload limits
            const CHUNK_SIZE = 100;
            let inserted = 0;
            for (let i = 0; i < safeRecords.length; i += CHUNK_SIZE) {
              const chunk = safeRecords.slice(i, i + CHUNK_SIZE);

              // Attempt upsert natively avoiding duplicates based on UUID overlaps on 'merge' operations
              const { error } = await supabase
                .from(tableName)
                .upsert(chunk, { onConflict: "id" });
              if (!error) inserted += chunk.length;
            }

            summary[tableName] = inserted;
          }
        }
      }
    }

    return NextResponse.json({
      message: "Restore completed successfully.",
      mode,
      recovered_records: summary,
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "Failed to restore backup" },
      { status: 500 },
    );
  }
}

// Basic rudimentary CSV parsing reversing the `convertToCsv` escape strings
function parseCsv(csv: string) {
  if (!csv) return [];

  // Simplistic breakdown (Production parsers should use 'papaparse')
  const lines = csv.split("\n").filter((l) => l.trim() !== "");
  if (lines.length < 2) return [];

  // Parse the header grabbing rid of enclosing quotes
  const headers = lines[0].split(",").map((h) => h.replace(/^"|"$/g, ""));

  const results = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];

    // Match comma separated terms taking into account escaped quote blocks natively
    const matches = line.match(/(?:\"([^\"]*(?:\"\"[^\"]*)*)\")|([^\",]+)/g);

    if (matches) {
      const obj: any = {};
      matches.forEach((charMatched, idx) => {
        if (headers[idx]) {
          // Strip enclosing quotes and unscape `""` to `"`
          let raw = charMatched.replace(/^"|"$/g, "");
          raw = raw.replace(/""/g, '"');

          // Simple implicit string conversion
          if (raw === "") obj[headers[idx]] = null;
          else if (raw === "true") obj[headers[idx]] = true;
          else if (raw === "false") obj[headers[idx]] = false;
          else if (!isNaN(Number(raw)) && raw.trim() !== "")
            obj[headers[idx]] = Number(raw);
          else obj[headers[idx]] = raw;
        }
      });
      results.push(obj);
    }
  }
  return results;
}
