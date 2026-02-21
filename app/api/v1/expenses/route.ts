import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { withApiAuth, getPaginationParams } from "@/src/middleware/api-auth";
import { dispatchWebhook } from "@/src/lib/webhooks/dispatch";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// GET /api/v1/expenses
export async function GET(req: Request) {
  return withApiAuth(req, "expenses:read", async (request, user) => {
    const { page, per_page, rangeStart, rangeEnd } =
      getPaginationParams(request);

    const { data, error, count } = await supabase
      .from("expenses")
      .select("*", { count: "exact" })
      .eq("user_id", user.id)
      .order("date", { ascending: false })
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

// POST /api/v1/expenses
export async function POST(req: Request) {
  return withApiAuth(req, "expenses:write", async (request, user) => {
    try {
      const body = await request.json();

      if (!body.amount || !body.category) {
        return NextResponse.json(
          {
            error: {
              code: "BAD_REQUEST",
              message: "amount and category are required",
            },
          },
          { status: 400 },
        );
      }

      const { data, error } = await supabase
        .from("expenses")
        .insert({
          user_id: user.id,
          amount: body.amount,
          currency: body.currency || "USD",
          category: body.category,
          merchant: body.merchant || null,
          date: body.date || new Date().toISOString().split("T")[0],
          notes: body.notes || null,
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json(
          { error: { code: "DATABASE_ERROR", message: error.message } },
          { status: 500 },
        );
      }

      await dispatchWebhook(user.id, "expense.created", data).catch(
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
