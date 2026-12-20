import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { resolveUser } from "@/lib/auth";
import { detectVpn, clientIp } from "@/lib/services/vpn";
import { errorResponse, Errors } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CPAGRIP_FEED_URL = process.env.CPAGRIP_FEED_URL || "";
const CPAGRIP_SECRET_KEY = process.env.CPAGRIP_POSTBACK_SECRET || "";

function signTrackingId(trackingId: string, secret: string): string {
  if (!secret) return "";
  return crypto.createHmac("sha256", secret).update(trackingId).digest("hex");
}

export async function GET(req: NextRequest) {
  try {
    const user = await resolveUser();
    if (!user) throw Errors.unauthorized();

    const vpn = await detectVpn(clientIp(req.headers));
    if (vpn.blocked) {
      return NextResponse.json(
        {
          provider: "cpagrip",
          tracking_id: null,
          offer_url: null,
          available: false,
          reason: vpn.reason,
          message:
            "Offers unavailable: VPN/proxy/Tor traffic detected. Disable it and refresh.",
        },
        { status: 403 }
      );
    }

    if (!CPAGRIP_FEED_URL) {
      return NextResponse.json(
        {
          provider: "cpagrip",
          tracking_id: null,
          offer_url: null,
          available: false,
          reason: "missing_cpagrip_feed_url",
          message: "CPAGrip feed URL is not configured.",
        },
        { status: 503 }
      );
    }

    const trackingId = String(user.id);
    const sig = signTrackingId(trackingId, CPAGRIP_SECRET_KEY);

    const url = new URL(CPAGRIP_FEED_URL);
    url.searchParams.set("tracking_id", trackingId);
    if (sig) {
      url.searchParams.set("sig", sig);
    }

    return NextResponse.json({
      provider: "cpagrip",
      tracking_id: trackingId,
      offer_url: url.toString(),
      available: true,
      vpn_checked: vpn.checked,
      message: null,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
