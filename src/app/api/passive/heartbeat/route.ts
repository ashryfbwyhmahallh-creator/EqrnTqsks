import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface HeartbeatPayload {
  subid?: string;
  active_seconds?: number;
  platform?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as HeartbeatPayload;
    const subid = typeof body.subid === "string" ? body.subid.trim() : "";
    const activeSeconds =
      typeof body.active_seconds === "number" && Number.isFinite(body.active_seconds)
        ? Math.max(0, Math.floor(body.active_seconds))
        : 0;
    const platform = typeof body.platform === "string" ? body.platform : "unknown";

    if (!subid) {
      return NextResponse.json(
        { ok: false, error: "Missing subid" },
        { status: 400 }
      );
    }

    // هنا لاحقاً نربط التحقق الفعلي للبيانات/المكافأة وتطبيق قاعدة 70% للمستخدم و30% للمنصة
    // عند وجود تحويل/دخل مؤكد فقط
    const userShareRatio = 0.7;
    const platformShareRatio = 0.3;

    return NextResponse.json({
      ok: true,
      subid,
      platform,
      active_seconds: activeSeconds,
      split: {
        user_or_referral: userShareRatio,
        platform: platformShareRatio,
      },
      message: "Heartbeat received",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }
}
