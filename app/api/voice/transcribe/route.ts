import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio") as File;

    if (!audioFile) {
      return NextResponse.json(
        { error: "No audio file provided" },
        { status: 400 },
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const openAiKey = process.env.OPENAI_API_KEY;
    if (!openAiKey) {
      return NextResponse.json({
        text: "[Audio Transcription Unavailable: Missing OPENAI_API_KEY] — The mock output would appear here based on your dictation length and clarity.",
      });
    }

    const fetchFormData = new FormData();
    fetchFormData.append("file", audioFile);
    fetchFormData.append("model", "whisper-1");

    const response = await fetch(
      "https://api.openai.com/v1/audio/transcriptions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAiKey}`,
        },
        body: fetchFormData,
      },
    );

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || "Whisper API Failed");
    }

    const data = await response.json();

    return NextResponse.json({ text: data.text });
  } catch (error: any) {
    console.error("Transcription Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
