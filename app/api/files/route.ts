import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const moduleParam = searchParams.get("module");
    const linkedId = searchParams.get("linked_id");
    const isReceiptStr = searchParams.get("is_receipt");
    const isReceipt = isReceiptStr ? isReceiptStr === "true" : null;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let query = supabase
      .from("files")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false });

    if (moduleParam) {
      query = query.eq("linked_module", moduleParam);
    }
    if (linkedId) {
      query = query.eq("linked_id", linkedId);
    }
    if (isReceipt !== null) {
      query = query.eq("is_receipt", isReceipt);
    }

    const { data: files, error } = await query;

    if (error) {
      console.error("Error fetching files:", error);
      throw error;
    }

    return NextResponse.json({ files: files || [] });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
