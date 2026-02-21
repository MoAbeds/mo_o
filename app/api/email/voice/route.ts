import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const runtime = "edge";

/**
 * POST /api/email/voice
 * Generates a personalized voice note via ElevenLabs API.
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

  const {
    campaignContactId,
    script,
    voiceId = "rachel",
  } = await request.json();

  if (!process.env.ELEVENLABS_API_KEY) {
    return Response.json(
      { error: "ELEVENLABS_API_KEY not configured" },
      { status: 400 },
    );
  }

  // Create job record
  const { data: job, error: jobErr } = await supabase
    .from("voice_generation_jobs")
    .insert({
      campaign_contact_id: campaignContactId,
      script,
      voice_id: voiceId,
      status: "processing",
    } as any)
    .select()
    .single();

  if (jobErr) return Response.json({ error: jobErr.message }, { status: 500 });

  try {
    // Call ElevenLabs text-to-speech
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": process.env.ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: script,
          model_id: "eleven_monolingual_v1",
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      },
    );

    if (!response.ok) {
      const err = await response.text();
      await supabase
        .from("voice_generation_jobs")
        .update({ status: "failed", error: err } as any)
        .eq("id", job.id);
      return Response.json({ error: err }, { status: 500 });
    }

    // In production: upload audio buffer to Supabase Storage, get public URL
    // For now return the job ID so the client can poll status
    await supabase
      .from("voice_generation_jobs")
      .update({
        status: "done",
        completed_at: new Date().toISOString(),
        // output_url would be set after uploading to storage
      } as any)
      .eq("id", job.id);

    return Response.json({ jobId: job.id, status: "done" });
  } catch (error: any) {
    await supabase
      .from("voice_generation_jobs")
      .update({ status: "failed", error: error.message } as any)
      .eq("id", job.id);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
