import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import Anthropic from "@anthropic-ai/sdk";

export async function POST(req: Request) {
  try {
    const { headers } = await req.json();

    if (!headers) {
      return NextResponse.json(
        { error: "No headers provided" },
        { status: 400 },
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;
    if (!anthropicApiKey) {
      // Mock response if no API key is provided for Claude to prevent crashes
      return NextResponse.json({
        analysis:
          "Mock Analysis: We noticed some DMARC misalignment and a missing DKIM signature on the secondary transit relay. Your ANTHROPIC_API_KEY is not configured, so AI analysis is running in mockup mode.",
        recommendations: [
          "Ensure DKIM alignement matches the sending domain strictly.",
          "Verify the Return-Path is configured for bounce handling.",
          "Keep HTML to text ratio balanced.",
        ],
        spam_score_estimate: 2.8,
      });
    }

    const anthropic = new Anthropic({
      apiKey: anthropicApiKey,
    });

    const prompt = `Analyze these raw email headers for deliverability issues, spam triggers, and authentication failures. Provide a JSON response with 'analysis' (string summarizing the finding), 'recommendations' (array of strings fixing issues), and 'spam_score_estimate' (number 0-10, 10 being pure spam). 

Headers:
${headers}
`;

    const msg = await anthropic.messages.create({
      model: "claude-3-haiku-20240307", // using Haiku for speed
      max_tokens: 1024,
      system:
        "You are an expert postmaster and email delivery engineer. You must output ONLY valid JSON.",
      messages: [{ role: "user", content: prompt }],
    });

    const textResponse = (msg.content[0] as any).text;

    try {
      // Find json block if wrapped in markdown
      const jsonStr = textResponse
        .replace(/^```json\n/, "")
        .replace(/\n```$/, "");
      const parsed = JSON.parse(jsonStr);
      return NextResponse.json(parsed);
    } catch (e) {
      // Fallback if not strict JSON
      return NextResponse.json({
        analysis: textResponse,
        recommendations: ["Parse Error: Review raw output"],
        spam_score_estimate: 5,
      });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
