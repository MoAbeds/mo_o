import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // 1. Upload the image to Supabase Storage
    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const storagePath = `receipts/${user.id}/${timestamp}_${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("apex-files")
      .upload(storagePath, file);

    if (uploadError) throw uploadError;

    // 2. Get a temporary signed URL (valid for 5 mins) to give to Claude
    const { data: signedData, error: signedError } = await supabase.storage
      .from("apex-files")
      .createSignedUrl(storagePath, 300);

    if (signedError || !signedData)
      throw signedError || new Error("Failed to get signed URL");

    const signedUrl = signedData.signedUrl;

    // 3. Send to Anthropic Claude 3.5 Sonnet Vision
    // Note: For receipts, haiku is usually fast enough, but sonnet is more accurate for complex layouts. Let's use Haiku for speed/cost.
    const CLAUDE_API_KEY = process.env.ANTHROPIC_API_KEY;
    if (!CLAUDE_API_KEY) {
      // Early fallback if no API key is set yet (simulate or fail)
      throw new Error("Missing ANTHROPIC_API_KEY environment variable");
    }

    const systemPrompt = `You are an expert receipt parsing assistant. Extract information from the provided receipt or invoice image. 
Return ONLY a valid JSON object with the exact following schema, nothing else. Do not wrap in markdown tags like \`\`\`json.
{
    "merchant_name": "string or null",
    "amount_total": number (float) or null,
    "date": "YYYY-MM-DD" or null,
    "category": "one of: Meals & Entertainment, Cloud/Hosting, Software/Tools, Office Supplies, Travel, Equipment, Marketing, Professional Services, Other",
    "line_items": [{"description": "string", "amount": number}],
    "tax_amount": number or null,
    "tip_amount": number or null,
    "payment_method": "string or null",
    "confidence": number between 0.0 and 1.0 representing your confidence in this extraction
}
If a field is illegible or missing, use null.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": CLAUDE_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-3-haiku-20240307",
        max_tokens: 1024,
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "url",
                  url: signedUrl,
                },
              },
              {
                type: "text",
                text: "Please extract the receipt details from this image.",
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error("Anthropic API Error:", errBody);
      throw new Error(`Vision API failed: ${response.statusText}`);
    }

    const anthropicData = await response.json();

    let extractedData = {};

    // 4. Parse Claude Response
    try {
      const rawContent = anthropicData.content[0].text.trim();
      // Remove markdown wrapper if it occasionally hallucinated one
      const cleanedContent = rawContent
        .replace(/^```json/i, "")
        .replace(/```$/i, "")
        .trim();
      extractedData = JSON.parse(cleanedContent);
    } catch (parseError) {
      console.error(
        "Failed to parse Claude JSON output:",
        anthropicData.content[0].text,
      );
      // We use partial defaults if parsing fails entirely, though it rarely does with strict prompting
      extractedData = { confidence: 0.1 };
    }

    const typedData = extractedData as any;

    // 5. Save the file record with OCR Data
    const { data: fileRecord, error: dbError } = await supabase
      .from("files")
      .insert({
        user_id: user.id,
        bucket: "apex-files",
        storage_path: storagePath,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,

        // OCR Flags
        is_receipt: true,
        ocr_merchant: typedData.merchant_name || null,
        ocr_amount: typedData.amount_total || null,
        ocr_date: typedData.date || null,
        ocr_category: typedData.category || null,
        ocr_confidence: typedData.confidence || null,
        ocr_raw_text: JSON.stringify(typedData),
      })
      .select()
      .single();

    if (dbError) throw dbError;

    // 6. Return structured response to frontend
    return NextResponse.json({
      file_id: fileRecord.id, // Reference to attach later
      merchant: typedData.merchant_name,
      amount: typedData.amount_total,
      date: typedData.date,
      category: typedData.category,
      confidence: typedData.confidence,
      raw: typedData,
    });
  } catch (error: any) {
    console.error("Receipt Scan Error:", error);
    return NextResponse.json(
      { error: error.message || "Scanning failed" },
      { status: 500 },
    );
  }
}
