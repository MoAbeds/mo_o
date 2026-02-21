import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const contactId = searchParams.get("contact_id");
  const dealId = searchParams.get("deal_id");
  const unreadOnly = searchParams.get("unread_only") === "true";

  let query = supabase
    .from("email_threads")
    .select(
      `
            *,
            contacts(first_name, last_name, company, email, avatar_url)
        `,
    )
    .eq("user_id", user.id)
    .order("last_message_at", { ascending: false })
    .limit(100);

  if (contactId) query = query.eq("contact_id", contactId);
  if (dealId) query = query.eq("deal_id", dealId);
  if (unreadOnly) query = query.eq("is_unread", true);

  // If viewing inbox organically, we might want to only see matched threads
  if (!contactId && !dealId) {
    // query = query.not("contact_id", "is", null);
  }

  const { data: threads, error } = await query;

  if (error) {
    return new NextResponse(error.message, { status: 500 });
  }

  return NextResponse.json(threads);
}
