import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { withApiAuth } from "@/src/middleware/api-auth";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// GET /api/v1/tasks/[id]
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiAuth(req, "tasks:read", async (request, user) => {
    const { id } = await params;

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Task not found" } },
        { status: 404 },
      );
    }

    return NextResponse.json({ data });
  });
}

// PATCH /api/v1/tasks/[id]
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiAuth(req, "tasks:write", async (request, user) => {
    const { id } = await params;

    try {
      const body = await request.json();

      const { data, error } = await supabase
        .from("tasks")
        .update(body)
        .eq("id", id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error || !data) {
        return NextResponse.json(
          {
            error: {
              code: "NOT_FOUND",
              message: "Task not found or invalid updates",
            },
          },
          { status: 404 },
        );
      }

      return NextResponse.json({ data });
    } catch (err: any) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Invalid JSON payload" } },
        { status: 400 },
      );
    }
  });
}

// DELETE /api/v1/tasks/[id]
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiAuth(req, "tasks:write", async (request, user) => {
    const { id } = await params;

    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json(
        { error: { code: "DATABASE_ERROR", message: error.message } },
        { status: 500 },
      );
    }

    return new NextResponse(null, { status: 204 });
  });
}
