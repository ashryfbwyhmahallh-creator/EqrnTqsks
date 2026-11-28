import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { resolveUser } from "@/lib/auth";
import { detectVpn, clientIp } from "@/lib/services/vpn";
import { errorResponse, Errors } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OFFERWALL_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_OFFERWALL_API_KEY || "A4TfTqneEKPQhyQw0KqQucqQsQqUUN";
const OFFERWALL_SECRET_KEY = process.env.OFFERWALL_SECRET_KEY || "";

function signUserId(userId: string, secret: string): string {
  if (!secret) return "";
  return crypto.createHmac("sha256", secret).update(userId).digest("hex");
}

export async function GET(req: NextRequest) {
  try {
    const user = await resolveUser();
    if (!user) throw Errors.unauthorized();

    const vpn = await detectVpn(clientIp(req.headers));
    if (vpn.blocked) {
      return NextResponse.json(
        {
          subid: null,
          offerwall_url: null,
          available: false,
          demo: false,
          reason: vpn.reason,
          message:
            "Offerwall unavailable: VPN/proxy/Tor traffic detected. Disable it and refresh.",
        },
        { status: 403 }
      );
    }

    const subid = String(user.id);
    const sig = signUserId(subid, OFFERWALL_SECRET_KEY);

    const params = new URLSearchParams({
      apiKey: OFFERWALL_PUBLIC_KEY,
      userId: subid,
    });
    if (sig) {
      params.set("sig", sig);
    }

    const offerwallUrl = `https://offerwall.me/wall?${params.toString()}`;

    return NextResponse.json({
      subid,
      offerwall_url: offerwallUrl,
      available: true,
      demo: false,
      vpn_checked: vpn.checked,
      message: null,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
