import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { withApiAuth, getPaginationParams } from "@/src/middleware/api-auth";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// GET /api/v1/notes
export async function GET(req: Request) {
  return withApiAuth(req, "notes:read", async (request, user) => {
    const { page, per_page, rangeStart, rangeEnd } =
      getPaginationParams(request);

    const { data, error, count } = await supabase
      .from("note_pages")
      .select("id, title, is_favorite, created_at, updated_at", {
        count: "exact",
      })
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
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

// POST /api/v1/notes
export async function POST(req: Request) {
  return withApiAuth(req, "notes:write", async (request, user) => {
    try {
      const body = await request.json();

      if (!body.title) {
        return NextResponse.json(
          { error: { code: "BAD_REQUEST", message: "title is required" } },
          { status: 400 },
        );
      }

      const { data, error } = await supabase
        .from("note_pages")
        .insert({
          user_id: user.id,
          title: body.title,
          content: body.content || null,
          is_favorite: body.is_favorite || false,
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json(
          { error: { code: "DATABASE_ERROR", message: error.message } },
          { status: 500 },
        );
      }

      return NextResponse.json({ data }, { status: 201 });
    } catch (err: any) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid JSON payload" } },
        { status: 400 },
      );
    }
  });
}
