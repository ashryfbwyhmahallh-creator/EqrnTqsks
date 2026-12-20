import type { SupabaseClient } from "@supabase/supabase-js";
import { applyLedger } from "@/lib/services/wallet";
import { AppError } from "@/lib/errors";

export interface PostbackInput {
  subid: string;
  lead_id: string;
  campaign_id?: string | null;
  campaign_name?: string | null;
  payout: string;
  event_type?: string | null;
  country?: string | null;
}

export interface PostbackResult {
  duplicate: boolean;
  credited: boolean;
  points: number;
  referralPoints?: number;
  platformPoints?: number;
  commissionPercent?: number;
}

const PLATFORM_SHARE_PERCENT = 30;
const BASE_USER_SHARE_PERCENT = 70;
const REFERRAL_SHARE_PERCENT = 20;

// 1.0 payout = 100 points, 0.5 payout = 50 points
export function parsePayoutToPoints(payout: string): number {
  const cleaned = String(payout).trim().replace(/^\$/, "");
  if (!/^\d+(\.\d{1,6})?$/.test(cleaned)) {
    throw new AppError(`Invalid payout value: ${payout}`, "INVALID_PAYOUT", 400);
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) {
    throw new AppError("Payout must be greater than 0", "INVALID_PAYOUT", 400);
  }
  const points = Math.round(num * 100);
  if (!Number.isSafeInteger(points) || points <= 0) {
    throw new AppError("Payout too large", "INVALID_PAYOUT", 400);
  }
  return points;
}

export function isReversalEvent(eventType?: string | null): boolean {
  if (!eventType) return false;
  return ["reversal", "reversed", "chargeback", "refund", "void"].includes(
    eventType.toLowerCase().trim()
  );
}

export function isConfirmedEvent(eventType?: string | null): boolean {
  if (!eventType) return true;
  const t = eventType.toLowerCase().trim();
  if (["reversal", "reversed", "chargeback", "refund", "void"].includes(t)) return false;
  if (["pending", "hold", "unconfirmed"].includes(t)) return false;
  return true;
}

function pctPoints(totalPoints: number, percent: number): number {
  return Math.floor((totalPoints * percent) / 100);
}

export async function processPostback(
  admin: SupabaseClient,
  input: PostbackInput
): Promise<PostbackResult> {
  const totalPoints = parsePayoutToPoints(input.payout);

  // التحقق من المستخدم المرتبط بـ subid
  const { data: user, error: userErr } = await admin
    .from("profiles")
    .select("id, referred_by, is_blocked")
    .eq("id", input.subid)
    .maybeSingle();

  if (userErr) {
    throw new AppError(userErr.message, "USER_LOOKUP_FAILED", 500);
  }
  if (!user) {
    throw new AppError("Unknown subid (user does not exist)", "UNKNOWN_USER", 404);
  }
  if (user.is_blocked) {
    throw new AppError("User is blocked", "CPA_BLOCKED", 403);
  }

  const reversal = isReversalEvent(input.event_type);
  const confirmed = isConfirmedEvent(input.event_type);

  // معالجة الاسترداد / العكس إن وجد
  if (reversal) {
    const { data: priorCredit } = await admin
      .from("transactions")
      .select("id, points")
      .eq("reference", input.lead_id)
      .in("type", ["CPA_REWARD", "OFFER_REWARD"])
      .maybeSingle();

    if (priorCredit && Number(priorCredit.points) > 0) {
      await applyLedger(admin, {
        userId: user.id,
        type: "WITHDRAWAL_REVERSAL",
        status: "available",
        points: -Math.abs(Number(priorCredit.points)),
        reference: `rev:${input.lead_id}`,
        description: `Reversal for CPAGrip offer ${input.campaign_name ?? input.campaign_id ?? input.lead_id}`,
      });
    }

    const { data: priorRefCredit } = await admin
      .from("transactions")
      .select("id, user_id, points")
      .eq("reference", `ref:${input.lead_id}`)
      .eq("type", "REFERRAL_REWARD")
      .maybeSingle();

    if (priorRefCredit && Number(priorRefCredit.points) > 0 && priorRefCredit.user_id) {
      await applyLedger(admin, {
        userId: String(priorRefCredit.user_id),
        type: "WITHDRAWAL_REVERSAL",
        status: "available",
        points: -Math.abs(Number(priorRefCredit.points)),
        reference: `rev_ref:${input.lead_id}`,
        description: `Referral reversal for ${input.lead_id}`,
      });
    }

    return {
      duplicate: false,
      credited: false,
      points: 0,
      referralPoints: 0,
      platformPoints: 0,
      commissionPercent: 0,
    };
  }

  // منع التكرار عبر فحص وجود عملية سابقة بنفس lead_id
  const { data: existingTx, error: dupErr } = await admin
    .from("transactions")
    .select("id")
    .eq("reference", input.lead_id)
    .maybeSingle();

  if (dupErr) {
    throw new AppError(dupErr.message, "DUPLICATE_CHECK_FAILED", 500);
  }
  if (existingTx) {
    return {
      duplicate: true,
      credited: false,
      points: 0,
    };
  }

  // حساب النسب:
  // الموقع: 30%
  // المستخدم الأساسي: 70% - تُخصم منها نسبة الإحالة (20%) عند وجود محيل صالح
  let referralPercent = 0;
  let referrerId: string | null = null;

  if (user.referred_by && String(user.referred_by) !== String(user.id)) {
    const { data: referrer } = await admin
      .from("profiles")
      .select("id, is_blocked")
      .eq("id", user.referred_by)
      .maybeSingle();

    if (referrer && !referrer.is_blocked) {
      referrerId = String(referrer.id);
      referralPercent = REFERRAL_SHARE_PERCENT;
    }
  }

  const platformPoints = pctPoints(totalPoints, PLATFORM_SHARE_PERCENT);
  const referralPoints = referrerId ? pctPoints(totalPoints, referralPercent) : 0;
  const userNetPercent = Math.max(0, BASE_USER_SHARE_PERCENT - referralPercent);
  const userPoints = pctPoints(totalPoints, userNetPercent);

  const status = confirmed ? "available" : "pending";
  const label = input.campaign_name ?? input.campaign_id ?? "CPAGrip conversion";

  if (userPoints > 0) {
    await applyLedger(admin, {
      userId: user.id,
      type: "CPA_REWARD",
      status,
      points: userPoints,
      reference: input.lead_id,
      description: `CPAGrip reward: ${label}`,
    });
  }

  if (confirmed && referrerId && referralPoints > 0) {
    await applyLedger(admin, {
      userId: referrerId,
      type: "REFERRAL_REWARD",
      status: "available",
      points: referralPoints,
      reference: `ref:${input.lead_id}`,
      description: `Referral commission (${referralPercent}% of offer value)`,
    });
  }

  return {
    duplicate: false,
    credited: confirmed && userPoints > 0,
    points: userPoints,
    referralPoints,
    platformPoints,
    commissionPercent: referralPercent,
  };
}
