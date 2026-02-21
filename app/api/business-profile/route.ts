import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    let { data: profile, error } = await supabase
      .from("business_profile")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (error && error.code !== "PGRST116") {
      console.error("Error fetching business profile:", error);
      return NextResponse.json(
        { error: "Failed to fetch profile" },
        { status: 500 },
      );
    }

    // Return default stub if not found
    if (!profile) {
      profile = {
        business_name: "",
        owner_name: "",
        email: user.email,
        invoice_prefix: "INV",
        invoice_next_number: 1,
        default_payment_terms: 30,
        default_currency: "USD",
        default_tax_rate: 0,
      };
    }

    return NextResponse.json(profile);
  } catch (error) {
    console.error("Error in GET /api/business-profile:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();

    const { data, error } = await supabase
      .from("business_profile")
      .upsert(
        {
          user_id: user.id,
          ...body,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      )
      .select()
      .single();

    if (error) {
      console.error("Error updating business profile:", error);
      return NextResponse.json(
        { error: "Failed to update profile" },
        { status: 500 },
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in POST /api/business-profile:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
