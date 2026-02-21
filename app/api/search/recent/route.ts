import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

export const runtime = "edge";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost:54321",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "dummy-key-for-build",
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { data: recent, error } = await (
    supabase.from("recent_searches") as any
  )
    .select("id, query, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  if (error) {
    return new Response("Internal Error", { status: 500 });
  }

  // Deduplicate queries (Supabase order above helps keep the most recent duplicates first)
  const uniqueQueries = Array.from(
    new Set(recent.map((r: any) => r.query)),
  ).slice(0, 5);

  return Response.json(uniqueQueries);
}
