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

function getExpectedSecret(): string {
  return (
    process.env.PASSIVE_APP_SECRET ||
    process.env.POSTBACK_SECRET ||
    ""
  );
}

async function handle(req: NextRequest) {
  try {
    rateLimit("passive_postback:" + getClientIp(req.headers), 120, 60000);

    const sp = req.nextUrl.searchParams;
    let body: Record<string, unknown> = {};

    if (req.method === "POST") {
      try {
        body = await req.json();
      } catch {
        body = {};
      }
    }

    const pick = (keys: string[]): string | null => {
      for (const k of keys) {
        const qVal = sp.get(k) ?? sp.get(k.toUpperCase());
        if (qVal !== null && qVal !== "") return qVal;
        const bVal = body[k] ?? body[k.toUpperCase()];
        if (bVal !== undefined && bVal !== null && String(bVal) !== "") {
          return String(bVal);
        }
      }
      return null;
    };

    const subid = pick(["subid", "user_id", "uid", "account_id"]);
    const eventId = pick(["event_id", "session_id", "tx_id", "lead_id", "id"]);
    const payout = pick(["payout", "amount", "earnings", "usd"]);
    const pointsParam = pick(["points"]);
    const secret = pick(["secret", "password", "key", "token"]);

    const expectedSecret = getExpectedSecret();
    if (expectedSecret) {
      if (!secret || !safeEqual(secret, expectedSecret)) {
        throw Errors.invalidPostback("Invalid passive app secret");
      }
    }

    if (!subid) throw Errors.invalidPostback("Missing subid");
    if (!eventId) throw Errors.invalidPostback("Missing event_id");

    // تحويل النقاط إلى قيمة دولار مكافئة إذا أرسل التطبيق النقاط مباشرة (100 نقطة = 1.0 دولار)
    let resolvedPayout = payout;
    if (!resolvedPayout && pointsParam) {
      const pts = Number(pointsParam);
      if (!Number.isFinite(pts) || pts <= 0) {
        throw Errors.invalidPostback("Invalid points value");
      }
      resolvedPayout = (pts / 100).toFixed(6);
    }

    if (!resolvedPayout) {
      throw Errors.invalidPostback("Missing payout or points");
    }

    const admin = createAdminClient();
    const result = await processPostback(admin, {
      subid,
      lead_id: `passive:${eventId}`,
      campaign_id: "passive_bandwidth_app",
      campaign_name: "Passive Income App",
      payout: resolvedPayout,
      event_type: "confirmed",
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
