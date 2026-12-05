import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { processPostback } from "@/lib/services/postback";
import { errorResponse, Errors } from "@/lib/errors";
import { getClientIp, rateLimit } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function readParams(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const get = (k: string) => sp.get(k) ?? sp.get(k.toUpperCase()) ?? null;

  return {
    subid: get("subid") ?? get("sid") ?? get("user_id") ?? get("uid"),
    lead_id:
      get("lead_id") ??
      get("leadid") ??
      get("lead") ??
      get("transaction_id") ??
      get("trans_id") ??
      get("tx_id"),
    campaign_id: get("campaign_id") ?? get("cid") ?? get("offer_id"),
    campaign_name: get("campaign_name") ?? get("cname") ?? get("offer_name"),
    payout: get("payout") ?? get("amount") ?? get("reward"),
    password: get("password") ?? get("pass") ?? get("secret") ?? get("key"),
    event_type: get("event") ?? get("event_type") ?? get("status"),
    country: get("country") ?? get("geo"),
  };
}

function getExpectedSecret(): string {
  return (
    process.env.POSTBACK_SECRET ||
    process.env.POSTBACK_PASSWORD ||
    process.env.CPALEAD_POSTBACK_PASSWORD ||
    ""
  );
}

async function handle(req: NextRequest) {
  try {
    rateLimit("postback:" + getClientIp(req.headers), 120, 60000);

    const p = readParams(req);
    const expectedSecret = getExpectedSecret();

    if (expectedSecret) {
      if (!p.password || !safeEqual(p.password, expectedSecret)) {
        throw Errors.invalidPostback("Invalid postback password");
      }
    }

    if (!p.subid) throw Errors.invalidPostback("Missing subid");
    if (!p.lead_id) throw Errors.invalidPostback("Missing lead_id");
    if (!p.payout) throw Errors.invalidPostback("Missing payout");

    const admin = createAdminClient();
    const result = await processPostback(admin, {
      subid: p.subid,
      lead_id: p.lead_id,
      campaign_id: p.campaign_id,
      campaign_name: p.campaign_name,
      payout: p.payout,
      event_type: p.event_type,
      country: p.country,
    });

    if (result.duplicate) {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        credited: false,
        points: 0,
      });
    }

    return NextResponse.json({
      ok: true,
      duplicate: false,
      credited: result.credited,
      points: result.points,
      referral_points: result.referralPoints ?? 0,
      platform_points: result.platformPoints ?? 0,
      commission_percent: result.commissionPercent ?? 0,
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}
