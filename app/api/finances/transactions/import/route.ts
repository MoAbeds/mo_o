import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import Papa from "papaparse";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || "dummy",
});

export const maxDuration = 60; // Allow 60 seconds for AI processing

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const accountId = formData.get("account_id") as string;

    if (!file || !accountId) {
      return NextResponse.json(
        { error: "File and account_id required" },
        { status: 400 },
      );
    }

    const text = await file.text();

    // Parse CSV using PapaParse
    const { data: rows, errors } = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      // optionally clean up whitespace in headers
      transformHeader: (header) => header.trim().toLowerCase(),
    });

    if (errors.length > 0 && rows.length === 0) {
      return NextResponse.json(
        { error: "Failed to parse CSV" },
        { status: 400 },
      );
    }

    const transactionsToInsert: any[] = [];

    // Heuristics for common bank CSV column names
    const dateHeaders = [
      "date",
      "transaction date",
      "posting date",
      "post date",
    ];
    const amountHeaders = ["amount", "transaction amount", "value"];
    const _outHeaders = ["debit", "withdrawal"]; // Fallbacks if positive/negative amounts are split
    const _inHeaders = ["credit", "deposit"];
    const descriptionHeaders = [
      "description",
      "name",
      "payee",
      "merchant name",
      "transaction description",
    ];

    for (const row of rows as any[]) {
      // Find the correct keys based on headers
      const keys = Object.keys(row);

      let dateVal = "";
      let amountVal = 0;
      let descVal = "";

      // Date
      const dtKey = keys.find((k) => dateHeaders.includes(k));
      if (dtKey) dateVal = row[dtKey];

      // Description
      const descKey = keys.find((k) => descriptionHeaders.includes(k));
      if (descKey) descVal = row[descKey];

      // Amount
      const amtKey = keys.find((k) => amountHeaders.includes(k));
      if (amtKey) {
        // Remove commas and dollar signs, convert to number
        amountVal = parseFloat(row[amtKey].replace(/[^0-9.-]+/g, ""));
      } else {
        // Checking split debit/credit columns
        const outKey = keys.find((k) => _outHeaders.includes(k));
        const inKey = keys.find((k) => _inHeaders.includes(k));
        if (outKey && row[outKey])
          amountVal = -Math.abs(
            parseFloat(row[outKey].replace(/[^0-9.-]+/g, "")),
          );
        else if (inKey && row[inKey])
          amountVal = Math.abs(
            parseFloat(row[inKey].replace(/[^0-9.-]+/g, "")),
          );
      }

      if (dateVal && descVal && !isNaN(amountVal)) {
        // Ensure date is yyyy-mm-dd (PapaParse usually leaves it as original string, need a basic parse)
        // A robust system would use date-fns to parse various formats, but JS Date works for standard US formats
        let formattedDateStr = dateVal;
        try {
          const d = new Date(dateVal);
          if (!isNaN(d.getTime())) {
            formattedDateStr = d.toISOString().split("T")[0];
          }
        } catch (e) {}

        transactionsToInsert.push({
          user_id: session.user.id,
          account_id: accountId,
          date: formattedDateStr,
          amount: amountVal,
          name: descVal.trim(),
          status: "pending_review",
        });
      }
    }

    if (transactionsToInsert.length === 0) {
      return NextResponse.json(
        { error: "No valid rows found in CSV." },
        { status: 400 },
      );
    }

    // --- AI Categorization (Batch of first 50 transactions to save time/tokens) ---
    // Instead of doing all, we'll do up to 50 here. The rest can be done on demand or async.
    const batchToCategorize = transactionsToInsert.slice(0, 50);

    if (process.env.ANTHROPIC_API_KEY) {
      try {
        // Prepare a tight prompt
        const categories = [
          "Food & Dining",
          "Transport",
          "Shopping",
          "Entertainment",
          "Health",
          "Education",
          "Housing",
          "Utilities",
          "SaaS/Tools",
          "Marketing",
          "Payroll",
          "Office",
          "Other",
        ];

        const promptLines = batchToCategorize.map(
          (t, idx) =>
            `[ID:${idx}] Merchant/Desc: "${t.name}" | Amount: ${t.amount}`,
        );

        const msg = await anthropic.messages.create({
          model: "claude-3-5-haiku-latest",
          max_tokens: 1000,
          system: `You are an AI assistant that classifies financial bank transactions. Only pick exactly from the provided categories. 
Categories: ${categories.join(", ")}.
Return the response as a JSON dictionary matching the requested format: {"results": [{"id": 0, "category": "Food & Dining", "clean_merchant": "Starbucks"}]}`,
          messages: [
            {
              role: "user",
              content: `Please classify these transactions and extract the clean merchant name.\n\n${promptLines.join("\n")}`,
            },
          ],
        });

        const responseText = (msg.content[0] as any).text;
        // Safely parse JSON from Claude
        const match = responseText.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (parsed.results && Array.isArray(parsed.results)) {
            for (const res of parsed.results) {
              if (res.id !== undefined && batchToCategorize[res.id]) {
                batchToCategorize[res.id].ai_suggested_category = res.category;
                if (res.clean_merchant) {
                  batchToCategorize[res.id].merchant_name = res.clean_merchant;
                }
              }
            }
          }
        }
      } catch (e) {
        console.error("AI Categorization failed:", e);
        // Continue without AI if it fails
      }
    }

    // Bulk insert to Supabase
    // Note: In real life you'd want to check for duplicates using a deterministic hash of date+amount+name
    // So let's generate a naive plaid_transaction_id alternative for deduping
    const finalInserts = transactionsToInsert.map((t) => ({
      ...t,
      // A pseudo unique ID so we can avoid duplicate imports
      plaid_transaction_id: `csv-${t.account_id}-${t.date}-${t.amount}-${Buffer.from(t.name).toString("base64").substring(0, 10)}`,
    }));

    // @ts-ignore
    // @ts-ignore
    const { error: insertError } = await supabase
      .from("bank_transactions")
      .upsert(finalInserts as any, {
        onConflict: "plaid_transaction_id",
        ignoreDuplicates: true,
      });

    if (insertError) throw insertError;

    return NextResponse.json({ success: true, count: finalInserts.length });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
