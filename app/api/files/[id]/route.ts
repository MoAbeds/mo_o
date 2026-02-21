import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Verify ownership and get path
    const { data: file, error: fetchError } = (await supabase
      .from("files")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("is_deleted", false)
      .single()) as { data: any; error: any };

    if (fetchError || !file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Get signed url (valid for 1 hour)
    const { data, error } = await supabase.storage
      .from(file.bucket || "apex-files")
      .createSignedUrl(file.storage_path, 3600);

    if (error || !data) {
      throw error || new Error("Failed to generate signed URL");
    }

    return NextResponse.json({ url: data.signedUrl, file });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Soft delete the DB record
    const { data: file, error: updateError } = (await supabase
      .from("files")
      .update({ is_deleted: true } as any)
      .eq("id", id)
      .eq("user_id", user.id)
      .select()
      .single()) as { data: any; error: any };

    if (updateError || !file) {
      return NextResponse.json(
        { error: "File not found or update failed" },
        { status: 400 },
      );
    }

    // Note: We leave the storage file alone for safety, only doing soft removal from UI

    return NextResponse.json({ success: true, id: id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
