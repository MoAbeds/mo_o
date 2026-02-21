import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "edge";
export const maxDuration = 60;

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || "dummy",
});

/**
 * POST /api/email/personalize
 * Takes contact data + email template → returns AI-personalized subject+body
 */
export async function POST(request: Request) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } },
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { contact, template, senderName, companyName } = await request.json();

  const systemPrompt = `You are an expert cold email copywriter creating hyper-personalized B2B outreach.
You write like a human — concise, warm, never salesy. You always reference something specific about the prospect.
You output ONLY valid JSON with keys: subject, body, icebreaker, pain_points`;

  const userPrompt = `Personalize this email template for:
Name: ${contact.first_name ?? ""} ${contact.last_name ?? ""}
Company: ${contact.company ?? "Unknown"}
Title: ${contact.title ?? ""}
Website: ${contact.website ?? ""}
LinkedIn: ${contact.linkedin_url ?? ""}
Known pain points: ${contact.pain_points ?? ""}

Template subject: ${template.subject}
Template body:
${template.body_html.replace(/<[^>]+>/g, "")}

Sender: ${senderName} from ${companyName}

Rules:
- Replace {{first_name}}, {{company}}, {{pain_point}}, {{icebreaker}} with hyper-personalized content  
- Keep the email under 150 words
- Subject line should be < 50 chars, curiosity-inducing, lowercase
- Icebreaker should reference something specific (funding, product, article, LinkedIn post)
- Pain point should relate to their industry/role

Return JSON only.`;

  try {
    const msg = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 1024,
      messages: [{ role: "user", content: userPrompt }],
      system: systemPrompt,
    });

    const raw = (msg.content[0] as any).text;
    // Extract JSON from response
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in response");
    const parsed = JSON.parse(jsonMatch[0]);

    return Response.json(parsed);
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
