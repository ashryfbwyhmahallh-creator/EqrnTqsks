import type { NextRequest } from "next/server";

export interface VpnCheckResult {
  blocked: boolean;
  checked: boolean;
  reason: string | null;
}

/**
 * Extracts the real client IP address from request headers (Vercel / Cloudflare / Proxy aware).
 */
export function clientIp(headers: Headers | NextRequest["headers"]): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  return "";
}

/**
 * Checks an IP address against ProxyCheck (when configured) with fail-closed fallback
 * on network/API errors so VPN/Proxy traffic cannot bypass restrictions.
 */
export async function detectVpn(ip: string): Promise<VpnCheckResult> {
  const normalizedIp = (ip || "").trim();

  if (!normalizedIp || normalizedIp === "127.0.0.1" || normalizedIp === "::1") {
    return {
      blocked: true,
      checked: false,
      reason: "missing_or_local_ip",
    };
  }

  const apiKey = (process.env.PROXYCHECK_API_KEY || "").trim();
  if (!apiKey) {
    const strict = process.env.STRICT_VPN_CHECK === "true";
    return {
      blocked: strict,
      checked: false,
      reason: strict ? "missing_proxycheck_key" : null,
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const url = `https://proxycheck.io/v2/${encodeURIComponent(normalizedIp)}?key=${encodeURIComponent(apiKey)}&vpn=1&asn=1`;
    const res = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      return {
        blocked: true,
        checked: false,
        reason: `proxycheck_http_${res.status}`,
      };
    }

    const data = (await res.json()) as Record<string, unknown>;
    const ipData = (data[normalizedIp] || {}) as Record<string, unknown>;
    const proxyFlag = String(ipData.proxy || "").toLowerCase();
    const typeLabel = String(ipData.type || "").toLowerCase();

    const isBlocked =
      proxyFlag === "yes" ||
      typeLabel.includes("vpn") ||
      typeLabel.includes("proxy") ||
      typeLabel.includes("tor") ||
      typeLabel.includes("hosting");

    return {
      blocked: isBlocked,
      checked: true,
      reason: isBlocked ? `proxycheck_${typeLabel || proxyFlag}` : null,
    };
  } catch {
    return {
      blocked: true,
      checked: false,
      reason: "proxycheck_timeout_or_error",
    };
  }
}
