import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { processPostback } from "@/lib/services/postback";
import { errorResponse, Errors } from "@/lib/errors";
import { getClientIp, rateLimit } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BYTES_PER_GB = 1024 * 1024 * 1024;
const TIER1_USD_PER_GB = 0.1; // أوروبا، آسيا، والولايات المتحدة الأمريكية
const OTHER_COUNTRIES_USD_PER_GB = 0.01; // بقية الدول

// قائمة رموز الدول الأوروبية والآسيوية والولايات المتحدة (ISO 3166-1 alpha-2)
const TIER1_COUNTRY_CODES = new Set([
  // الولايات المتحدة
  "US",
  // أوروبا
  "AL", "AD", "AT", "BY", "BE", "BA", "BG", "HR", "CY", "CZ", "DK", "EE",
  "FI", "FR", "DE", "GR", "HU", "IS", "IE", "IT", "XK", "LV", "LI", "LT",
  "LU", "MT", "MD", "MC", "ME", "NL", "MK", "NO", "PL", "PT", "RO", "RU",
  "SM", "RS", "SK", "SI", "ES", "SE", "CH", "UA", "GB", "VA",
  // آسيا
  "AF", "AM", "AZ", "BH", "BD", "BT", "BN", "KH", "CN", "GE", "HK", "IN",
  "ID", "IQ", "IL", "JP", "JO", "KZ", "KW", "KG", "LA", "LB", "MO", "MY",
  "MV", "MN", "MM", "NP", "KP", "OM", "PK", "PS", "PH", "QA", "SA", "SG",
  "KR", "LK", "SY", "TW", "TJ", "TH", "TL", "TR", "TM", "AE", "UZ", "VN",
  "YE",
]);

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

function getRatePerGb(countryCode: string | null): number {
  const normalized = (countryCode || "").trim().toUpperCase();
  if (normalized && TIER1_COUNTRY_CODES.has(normalized)) {
    return TIER1_USD_PER_GB;
  }
  return OTHER_COUNTRIES_USD_PER_GB;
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
    const bytesParam = pick(["bytes", "shared_bytes"]);
    const mbParam = pick(["mb", "shared_mb"]);
    const gbParam = pick(["gb", "shared_gb"]);
    const countryParam =
      pick(["country", "country_code", "cc"]) ||
      req.headers.get("x-vercel-ip-country");
    const secret = pick(["secret", "password", "key", "token"]);

    const expectedSecret = getExpectedSecret();
    if (expectedSecret) {
      if (!secret || !safeEqual(secret, expectedSecret)) {
        throw Errors.invalidPostback("Invalid passive app secret");
      }
    }

    if (!subid) throw Errors.invalidPostback("Missing subid");
    if (!eventId) throw Errors.invalidPostback("Missing event_id");

    const usdPerGb = getRatePerGb(countryParam);
    let resolvedPayout = payout;

    // 1. إذا أرسل التطبيق حجم البيانات (bytes / mb / gb) نحسب القيمة حسب الدولة
    if (!resolvedPayout && (bytesParam || mbParam || gbParam)) {
      let gb = 0;
      if (gbParam) {
        gb = Number(gbParam);
      } else if (mbParam) {
        gb = Number(mbParam) / 1024;
      } else if (bytesParam) {
        gb = Number(bytesParam) / BYTES_PER_GB;
      }

      if (!Number.isFinite(gb) || gb <= 0) {
        throw Errors.invalidPostback("Invalid bandwidth volume");
      }

      resolvedPayout = (gb * usdPerGb).toFixed(6);
    }

    // 2. إذا أرسل التطبيق النقاط مباشرة (100 نقطة = 1.00 دولار)
    if (!resolvedPayout && pointsParam) {
      const pts = Number(pointsParam);
      if (!Number.isFinite(pts) || pts <= 0) {
        throw Errors.invalidPostback("Invalid points value");
      }
      resolvedPayout = (pts / 100).toFixed(6);
    }

    if (!resolvedPayout) {
      throw Errors.invalidPostback("Missing payout, points, or bandwidth volume");
    }

    const admin = createAdminClient();
    const result = await processPostback(admin, {
      subid,
      lead_id: `passive:${eventId}`,
      campaign_id: "passive_bandwidth_app",
      campaign_name: "Passive Income App",
      payout: resolvedPayout,
      event_type: "confirmed",
      // بيانات إضافية للتوزيع إذا كانت دالة processPostback تقرأها
      platform_share_percent: 50,
      referral_share_percent: 20,
      creator_share_percent: 0,
      country_code: (countryParam || "OTHER").toUpperCase(),
      rate_per_gb_usd: usdPerGb,
    } as Parameters<typeof processPostback>[1]);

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
      commission_percent: result.commissionPercent ?? 20,
      rate_per_gb_usd: usdPerGb,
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
