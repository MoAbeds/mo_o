import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const runtime = "edge";

/**
 * POST /api/email/video
 * Submits a HeyGen video generation request per contact.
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
    avatarId = "default",
    templateId,
  } = await request.json();

  if (!process.env.HEYGEN_API_KEY) {
    return Response.json(
      { error: "HEYGEN_API_KEY not configured" },
      { status: 400 },
    );
  }

  // Create job record
  const { data: job, error: jobErr } = await supabase
    .from("video_generation_jobs")
    .insert({
      campaign_contact_id: campaignContactId,
      script,
      avatar_id: avatarId,
      template_id: templateId ?? null,
      status: "processing",
    } as any)
    .select()
    .single();

  if (jobErr) return Response.json({ error: jobErr.message }, { status: 500 });

  try {
    // Submit to HeyGen
    const heygenRes = await fetch("https://api.heygen.com/v2/video/generate", {
      method: "POST",
      headers: {
        "x-api-key": process.env.HEYGEN_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        video_inputs: [
          {
            character: { type: "avatar", avatar_id: avatarId },
            voice: {
              type: "text",
              input_text: script,
            },
            background: { type: "color", value: "#050810" },
          },
        ],
        dimension: { width: 1280, height: 720 },
      }),
    });

    if (!heygenRes.ok) {
      const err = await heygenRes.text();
      await supabase
        .from("video_generation_jobs")
        .update({ status: "failed", error: err } as any)
        .eq("id", job.id);
      return Response.json({ error: err }, { status: 500 });
    }

    const heygenData = await heygenRes.json();
    const videoId = heygenData?.data?.video_id;

    await supabase
      .from("video_generation_jobs")
      .update({
        status: "processing",
        heygen_video_id: videoId,
      } as any)
      .eq("id", job.id);

    return Response.json({
      jobId: job.id,
      heygenVideoId: videoId,
      status: "processing",
    });
  } catch (error: any) {
    await supabase
      .from("video_generation_jobs")
      .update({ status: "failed", error: error.message } as any)
      .eq("id", job.id);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

/**
 * GET /api/email/video?jobId=xxx
 * Polls HeyGen for video status and updates db.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");
  if (!jobId)
    return Response.json({ error: "jobId required" }, { status: 400 });

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } },
  );

  const { data: job } = await supabase
    .from("video_generation_jobs")
    .select("*")
    .eq("id", jobId)
    .single();
  if (!job?.heygen_video_id)
    return Response.json({ status: job?.status ?? "not_found" });

  if (!process.env.HEYGEN_API_KEY) return Response.json({ status: job.status });

  const res = await fetch(
    `https://api.heygen.com/v1/video_status.get?video_id=${job.heygen_video_id}`,
    {
      headers: { "x-api-key": process.env.HEYGEN_API_KEY },
    },
  );
  const data = await res.json();
  const statusMap: Record<string, string> = {
    completed: "done",
    failed: "failed",
    processing: "processing",
  };
  const newStatus = statusMap[data?.data?.status] ?? job.status;

  if (newStatus !== job.status) {
    await supabase
      .from("video_generation_jobs")
      .update({
        status: newStatus,
        output_url: data?.data?.video_url ?? null,
        thumbnail_url: data?.data?.thumbnail_url ?? null,
        completed_at: newStatus === "done" ? new Date().toISOString() : null,
      } as any)
      .eq("id", jobId);
  }

  return Response.json({ status: newStatus, videoUrl: data?.data?.video_url });
}
