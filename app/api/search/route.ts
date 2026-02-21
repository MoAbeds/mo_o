import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";

export const runtime = "edge";

interface SearchResult {
  type: "task" | "note" | "contact" | "deal" | "goal" | "event" | "expense";
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  icon: string;
  updated_at?: string;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  if (!q || q.length < 2) return Response.json([]);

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

  // Format query for strictly matching partial words (Prefix matching in tsquery uses :*)
  // e.g., 'mar' -> 'mar:*'
  const formattedQuery = q
    .split(/\s+/)
    .map((word) => `${word}:*`)
    .join(" & ");
  const ilikePattern = `%${q}%`; // Fallback for tables without search_vector

  // Replace spaces with `|` to form an OR tsquery string for the Postgres headline function
  // e.g "marketing strategy" -> "marketing | strategy"
  const rpcSearchQuery = q.split(/\s+/).join(" | ");

  const [tasks, notes, contacts, goals, deals, events] = await Promise.all([
    supabase
      .from("tasks")
      .select("id,title,status,priority,updated_at")
      .textSearch("search_vector", formattedQuery, { type: "websearch" })
      .limit(5),
    // Use the custom RPC function to get notes with ts_headline generated
    (supabase.rpc as any)("search_notes_with_headline", {
      search_query: rpcSearchQuery,
      usr_id: user.id,
    }),
    supabase
      .from("contacts")
      .select("id,first_name,last_name,company,updated_at")
      .textSearch("search_vector", formattedQuery, { type: "websearch" })
      .limit(5),
    supabase
      .from("goals")
      .select("id,title,category,updated_at")
      .ilike("title", ilikePattern)
      .limit(4),
    supabase
      .from("deals")
      .select("id,title,stage,value,updated_at")
      .textSearch("search_vector", formattedQuery, { type: "websearch" })
      .limit(4),
    supabase
      .from("events")
      .select("id,title,start_time,updated_at")
      .ilike("title", ilikePattern)
      .limit(4),
  ]);

  const results: SearchResult[] = [
    ...(tasks.data ?? []).map((t: any) => ({
      type: "task" as const,
      id: t.id,
      title: t.title,
      subtitle: `${t.priority} · ${t.status}`,
      href: `/tasks`,
      icon: "✅",
      updated_at: t.updated_at,
    })),
    ...(notes.data ?? []).map((n: any) => ({
      type: "note" as const,
      id: n.id,
      title: n.title ?? "Untitled",
      subtitle: n.headline || undefined, // Headline is pre-formatted HTML from Postgres
      href: `/notes?id=${n.id}`,
      icon: n.icon ?? "📄",
      updated_at: n.updated_at,
    })),
    ...(contacts.data ?? []).map((c: any) => ({
      type: "contact" as const,
      id: c.id,
      title: `${c.first_name} ${c.last_name ?? ""}`.trim(),
      subtitle: c.company ?? undefined,
      href: `/crm`,
      icon: "🤝",
      updated_at: c.updated_at,
    })),
    ...(goals.data ?? []).map((g: any) => ({
      type: "goal" as const,
      id: g.id,
      title: g.title,
      subtitle: g.category,
      href: `/goals`,
      icon: "🎯",
      updated_at: g.updated_at,
    })),
    ...(deals.data ?? []).map((d: any) => ({
      type: "deal" as const,
      id: d.id,
      title: d.title,
      subtitle: `${d.stage} · $${Number(d.value).toLocaleString()}`,
      href: `/crm`,
      icon: "💼",
      updated_at: d.updated_at,
    })),
    ...(events.data ?? []).map((e: any) => ({
      type: "event" as const,
      id: e.id,
      title: e.title,
      href: `/calendar`,
      icon: "📅",
      updated_at: e.updated_at,
    })),
  ];

  // Sort globally by recency if updated_at exists
  results.sort((a, b) => {
    if (!a.updated_at || !b.updated_at) return 0;
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });

  // Log recent search asynchronously if word is 3+ characters
  if (q.length >= 3 && results.length > 0) {
    (supabase.from("recent_searches") as any)
      .insert({
        user_id: user.id,
        query: q,
      })
      .then(({ error }: any) => {
        if (error) console.error("Error logging recent search:", error.message);
      });
  }

  return Response.json(results);
}
