import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Database } from "@/types/database.types";

// This route acts as a cron endpoint or manual trigger to update exchange rates daily
export async function POST(req: Request) {
  try {
    // Authenticate as service role to bypass RLS for inserting raw rates
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supabase = createClient<Database>(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get("Authorization");
    // Simple CRON protection if needed
    if (
      process.env.CRON_SECRET &&
      authHeader !== `Bearer ${process.env.CRON_SECRET}`
    ) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Fetch rates from open API (free, no key required)
    const response = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!response.ok) {
      throw new Error(`Exchange rate API error: ${response.status}`);
    }

    const data = await response.json();
    const baseCurrency = data.base_code || "USD";
    const rates = data.rates;

    if (!rates) {
      throw new Error("No rates returned from API");
    }

    const upsertData = Object.entries(rates).map(([currency, rate]) => ({
      from_currency: baseCurrency,
      to_currency: currency,
      rate: rate as number,
      fetched_at: new Date().toISOString(),
    }));

    // Upsert into our exchange_rates_cache table
    const { error } = await supabase
      .from("exchange_rates_cache")
      .upsert(upsertData, { onConflict: "from_currency,to_currency" });

    if (error) {
      console.error("Database upsert error:", error);
      throw new Error("Failed to cache rates");
    }

    return NextResponse.json({
      success: true,
      count: upsertData.length,
      base: baseCurrency,
    });
  } catch (error: any) {
    console.error("Error in currency rates sync:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
