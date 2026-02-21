import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import Anthropic from "@anthropic-ai/sdk";
import type { Database } from "@/types/database";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || "dummy",
});

const APEX_SYSTEM_PROMPT = `You are APEX AI, the intelligent assistant built into APEX OS — a unified personal and business operating system.

You have deep context about the user's life and business through the APEX OS platform:
- **Finance Module**: tracks expenses, income, bills, budgets, and net worth
- **Tasks & Projects**: Kanban boards, projects, subtasks, priorities, due dates
- **Goals & Habits**: life goals with milestones, daily habits with streak tracking
- **Calendar**: events, meetings, time blocks, time tracking
- **CRM**: contacts, deals pipeline, follow-ups, activities
- **Notes**: personal knowledge base with hierarchical pages
- **Health**: daily logs for sleep, mood, energy, stress, workouts
- **Business Intel**: KPIs, revenue, expenses, pipeline analysis

When the user shares data or asks questions:
1. Be concise, actionable, and strategic — like a brilliant EA/COO hybrid
2. Reference specific data when provided in the conversation
3. Suggest cross-module connections (e.g., "this goal ties to your Q1 revenue target")
4. Use structured responses (bullets, tables) when presenting analysis
5. Be proactive about spotting patterns, risks, and opportunities

Tone: Professional but warm. Brilliant but not condescending. Like a trusted advisor who knows everything about your business.`;

export const runtime = "edge";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: () => {},
        },
      },
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return new Response("Unauthorized", { status: 401 });

    const { messages, context } = await request.json();

    // Build context block if provided
    const contextBlock = context
      ? `\n\n<apex_context>\n${JSON.stringify(context, null, 2)}\n</apex_context>`
      : "";

    const systemWithContext = APEX_SYSTEM_PROMPT + contextBlock;

    // Create streaming response from Claude
    const stream = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 2048,
      system: systemWithContext,
      messages: messages.map((m: { role: string; content: string }) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      stream: true,
    });

    // Transform to ReadableStream
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
          if (event.type === "message_stop") {
            controller.close();
          }
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error: any) {
    console.error("APEX AI error:", error);
    return new Response(
      JSON.stringify({ error: error.message ?? "AI request failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
