import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import dns from "dns/promises";

export async function POST(req: Request) {
  try {
    const { domain } = await req.json();
    if (!domain)
      return NextResponse.json(
        { error: "Domain is required" },
        { status: 400 },
      );

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Normalize domain
    const cleanDomain = domain
      .toLowerCase()
      .replace(/^(https?:\/\/)?(www\.)?/, "")
      .split("/")[0];

    // Perform DNS Checks
    let spf_valid = false;
    let spf_record = null;
    let dkim_valid = false;
    let dkim_record = null; // Storing as DKIM record string just for context, though selector is usually what's queried. We'll simulate standard google selector.
    let dmarc_valid = false;
    let dmarc_record = null;

    try {
      // SPF Check (TXT record on domain)
      const txtRecords = await dns.resolveTxt(cleanDomain);
      const spf = txtRecords.find((records) =>
        records.some((r) => r.startsWith("v=spf1")),
      );
      if (spf) {
        spf_record = spf.join("");
        spf_valid = true;
      }

      // DMARC Check (TXT record on _dmarc.domain)
      try {
        const dmarcRecords = await dns.resolveTxt(`_dmarc.${cleanDomain}`);
        const dmarc = dmarcRecords.find((records) =>
          records.some((r) => r.startsWith("v=DMARC1")),
        );
        if (dmarc) {
          dmarc_record = dmarc.join("");
          dmarc_valid = true;
        }
      } catch (e) {
        // DMARC not found
      }

      // DKIM Check (Assuming google selector for simplicity in this demo tool)
      try {
        const dkimRecords = await dns.resolveTxt(
          `google._domainkey.${cleanDomain}`,
        );
        const dkim = dkimRecords.find((records) =>
          records.some((r) => r.startsWith("v=DKIM1")),
        );
        if (dkim) {
          dkim_record = dkim.join("");
          dkim_valid = true;
        }
      } catch (e) {
        // DKIM not found under google selector
      }
    } catch (dnsError) {
      console.error("DNS Lookup Error:", dnsError);
    }

    // Mock Blacklist checks
    const mockBlacklists = ["Spamhaus", "SURBL", "Barracuda"];
    const randomBlacklist =
      Math.random() > 0.8
        ? [mockBlacklists[Math.floor(Math.random() * mockBlacklists.length)]]
        : [];

    // Mock Inbox Placement
    const placements = ["primary", "promotions", "spam"];
    const gPlacement = dmarc_valid && spf_valid ? "primary" : "promotions";
    const oPlacement = dmarc_valid && spf_valid ? "primary" : "spam";

    // Calculate score
    let score = 100;
    if (!spf_valid) score -= 30;
    if (!dmarc_valid) score -= 20;
    if (!dkim_valid) score -= 10; // We assume false negatives since we only checked "google" selector
    if (randomBlacklist.length > 0) score -= 40;

    const scoreFinal = Math.max(0, score);

    // Store Check in Database
    const { data: healthCheck, error: insertError } = await supabase
      .from("domain_health_checks")
      .insert({
        user_id: user.id,
        domain: cleanDomain,
        spf_valid,
        spf_record,
        dkim_valid,
        dkim_selector: "google", // Hardcoded for this check
        dmarc_valid,
        dmarc_record,
        blacklisted_on: randomBlacklist,
        gmail_placement: gPlacement,
        outlook_placement: oPlacement,
        overall_score: scoreFinal,
      } as any)
      .select()
      .single();

    if (insertError) throw insertError;

    return NextResponse.json(healthCheck);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
