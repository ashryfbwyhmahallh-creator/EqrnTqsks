import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { resolveUser } from "@/lib/auth";
import { detectVpn, clientIp } from "@/lib/services/vpn";
import { errorResponse, Errors } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CPAGRIP_SCRIPT_ID = process.env.CPAGRIP_SCRIPT_ID || "1923527";
const CPAGRIP_SCRIPT_SRC =
  process.env.CPAGRIP_SCRIPT_SRC ||
  `https://filestrue.com/script_include.php?id=${encodeURIComponent(CPAGRIP_SCRIPT_ID)}`;
const CPAGRIP_SECRET_KEY = process.env.CPAGRIP_POSTBACK_SECRET || "";

/**
 * Generates an HMAC-SHA256 signature for the tracking ID to protect postback linking.
 */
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
          mode: "script",
          script_id: CPAGRIP_SCRIPT_ID,
          script_src: null,
          tracking_id: null,
          sig: null,
          offer_url: null,
          available: false,
          reason: vpn.reason,
          message:
            "Offers unavailable: VPN/proxy/Tor traffic detected. Disable it and refresh.",
        },
        { status: 403 }
      );
    }

    const trackingId = String(user.id);
    const sig = signTrackingId(trackingId, CPAGRIP_SECRET_KEY);

    return NextResponse.json({
      provider: "cpagrip",
      mode: "script",
      script_id: CPAGRIP_SCRIPT_ID,
      script_src: CPAGRIP_SCRIPT_SRC,
      tracking_id: trackingId,
      sig: sig || null,
      offer_url: CPAGRIP_SCRIPT_SRC,
      available: true,
      vpn_checked: vpn.checked,
      message: null,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
