import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import Anthropic from "@anthropic-ai/sdk";

export async function POST(req: Request) {
  try {
    const { transcript } = await req.json();
    if (!transcript)
      return NextResponse.json(
        { error: "No transcript provided" },
        { status: 400 },
      );

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;
    if (!anthropicApiKey) {
      return NextResponse.json({
        type: "unknown",
        original: transcript,
        error: "ANTHROPIC_API_KEY not configured",
      });
    }

    const anthropic = new Anthropic({ apiKey: anthropicApiKey });

    const prompt = `Parse this voice command into a structured action.
        
Command: '${transcript}'

Possible actions:
1. create_task: { title: string, priority: "low"|"medium"|"high", due_date: ISO date string or null }
2. log_expense: { title: string, amount: number, category: string, mode: "business"|"personal", date: ISO date string }
3. create_note: { title: string, content: string }
4. create_contact: { name: string, company: string, email: string }
5. search: { query: string, module: string }
6. unknown: { original: string }

Return strictly valid JSON with an 'action_type' field and a 'parameters' object field. Do not wrap in markdown or include any other text.
If no explicit priority is found, use 'medium'. If no mode is found for expense, use 'business'. If no date is found, use today's literal ISO date. Today is ${new Date().toISOString()}.
`;

    const msg = await anthropic.messages.create({
      model: "claude-3-haiku-20240307",
      max_tokens: 1024,
      system:
        "You are an AI assistant that parses raw natural language voice transcripts into structured JSON commands for a CRM system.",
      messages: [{ role: "user", content: prompt }],
    });

    const textResponse = (msg.content[0] as any).text;

    let parsed;
    try {
      const rawJson = textResponse
        .replace(/^\`\`\`json\\n/, "")
        .replace(/\\n\`\`\`$/, "")
        .trim();
      parsed = JSON.parse(rawJson);
    } catch (e) {
      console.error("Failed to parse Claude Voice JSON:", textResponse);
      return NextResponse.json({
        type: "unknown",
        original: transcript,
        error: "AI Parsing failed",
      });
    }

    // Map the parsed JSON to the requested output format for the client
    return NextResponse.json({
      type: parsed.action_type || "unknown",
      ...parsed.parameters,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
