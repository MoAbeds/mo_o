import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(request.url);
    const status = url.searchParams.get("status") || "pending_review";
    const accountId = url.searchParams.get("account_id");

    // @ts-ignore
    let query = supabase
      .from("bank_transactions")
      .select("*, bank_accounts(name, institution_name)")
      .eq("user_id", session.user.id)
      .order("date", { ascending: false });

    if (status !== "all") {
      query = query.eq("status", status);
    }
    if (accountId) {
      query = query.eq("account_id", accountId);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
