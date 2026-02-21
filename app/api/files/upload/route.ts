import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const moduleType = (formData.get("module") as string) || null;
    const linkedId = (formData.get("linked_id") as string) || null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const timestamp = Date.now();
    // sanitize file name
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const storagePath = `general/${user.id}/${timestamp}_${safeName}`;

    // 1. Upload to Storage
    const { error: uploadError } = await supabase.storage
      .from("apex-files")
      .upload(storagePath, file);

    if (uploadError) throw uploadError;

    // 2. Insert DB record
    const { data: fileRecord, error: dbError } = await supabase
      .from("files")
      .insert({
        user_id: user.id,
        bucket: "apex-files",
        storage_path: storagePath,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
        linked_module: moduleType,
        linked_id: linkedId || null,
      })
      .select()
      .single();

    if (dbError) {
      // Rollback storage if db fails (best effort)
      await supabase.storage.from("apex-files").remove([storagePath]);
      throw dbError;
    }

    return NextResponse.json({ file: fileRecord });
  } catch (error: any) {
    console.error("File upload error:", error);
    return NextResponse.json(
      { error: error.message || "Upload failed" },
      { status: 500 },
    );
  }
}
