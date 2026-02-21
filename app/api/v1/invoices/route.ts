import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { withApiAuth, getPaginationParams } from "@/src/middleware/api-auth";
import { dispatchWebhook } from "@/src/lib/webhooks/dispatch";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// GET /api/v1/invoices
export async function GET(req: Request) {
  return withApiAuth(req, "invoices:read", async (request, user) => {
    const { page, per_page, rangeStart, rangeEnd } =
      getPaginationParams(request);

    const { data, error, count } = await supabase
      .from("invoices")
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

// POST /api/v1/invoices
export async function POST(req: Request) {
  return withApiAuth(req, "invoices:write", async (request, user) => {
    try {
      const body = await request.json();

      if (!body.client_id || !body.total_amount) {
        return NextResponse.json(
          {
            error: {
              code: "BAD_REQUEST",
              message: "client_id and total_amount are required",
            },
          },
          { status: 400 },
        );
      }

      const { data, error } = await supabase
        .from("invoices")
        .insert({
          user_id: user.id,
          client_id: body.client_id, // Contact ID
          number: body.number || `INV-${Date.now().toString().slice(-6)}`,
          status: body.status || "draft",
          issue_date: body.issue_date || new Date().toISOString().split("T")[0],
          due_date:
            body.due_date ||
            new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
              .toISOString()
              .split("T")[0],
          total_amount: body.total_amount,
          currency: body.currency || "USD",
          line_items: body.line_items || [],
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json(
          { error: { code: "DATABASE_ERROR", message: error.message } },
          { status: 500 },
        );
      }

      await dispatchWebhook(user.id, "invoice.created", data).catch(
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
