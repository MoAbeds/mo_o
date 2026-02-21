import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { withApiAuth, getPaginationParams } from "@/src/middleware/api-auth";
import { dispatchWebhook } from "@/src/lib/webhooks/dispatch";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// GET /api/v1/contacts
// Standard REST list endpoint with pagination
export async function GET(req: Request) {
  return withApiAuth(req, "contacts:read", async (request, user) => {
    const { page, per_page, rangeStart, rangeEnd } =
      getPaginationParams(request);

    const { data, error, count } = await supabase
      .from("contacts")
      .select("*", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(rangeStart, rangeEnd);

    if (error) {
      return NextResponse.json(
        { error: { code: "DATABASE_ERROR", message: error.message } },
        { status: 500 },
      );
    }

    return NextResponse.json({
      data,
      meta: { total: count, page, per_page },
    });
  });
}

// POST /api/v1/contacts
// Standard REST create endpoint
export async function POST(req: Request) {
  return withApiAuth(req, "contacts:write", async (request, user) => {
    try {
      const body = await request.json();

      // Basic validation
      if (!body.first_name) {
        return NextResponse.json(
          { error: { code: "BAD_REQUEST", message: "first_name is required" } },
          { status: 400 },
        );
      }

      const { data, error } = await supabase
        .from("contacts")
        .insert({
          user_id: user.id,
          first_name: body.first_name,
          last_name: body.last_name || null,
          email: body.email || null,
          phone: body.phone || null,
          company: body.company || null,
          job_title: body.job_title || null,
          status: body.status || "Lead",
          lead_source: body.lead_source || "API",
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json(
          { error: { code: "DATABASE_ERROR", message: error.message } },
          { status: 500 },
        );
      }

      // Dispatch outbound webhook synchronously matching phase 19 patterns
      // In highly-scaled production environments, this would be tossed to a queue
      await dispatchWebhook(user.id, "contact.created", data).catch(
        console.error,
      );

      return NextResponse.json({ data }, { status: 201 });
    } catch (err: any) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid JSON payload" } },
        { status: 400 },
      );
    }
  });
}
