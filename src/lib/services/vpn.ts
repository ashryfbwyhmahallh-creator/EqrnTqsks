import type { NextRequest } from "next/server";

export interface VpnCheckResult {
  ip: string | null;
  blocked: boolean;
  checked: boolean;
  reason: string | null;
  provider?: string;
}

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\./,
  /^169\.254\./,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

function isPrivateOrInvalidIp(ip: string | null): boolean {
  if (!ip) return true;
  const trimmed = ip.trim();
  if (!trimmed || trimmed.toLowerCase() === "unknown") return true;
  return PRIVATE_IP_PATTERNS.some((re) => re.test(trimmed));
}

function normalizeIp(raw: string | null): string | null {
  if (!raw) return null;
  const first = raw.split(",")[0]?.trim() || "";
  if (!first) return null;
  // Strip IPv6-mapped IPv4 prefix
  const cleaned = first.replace(/^::ffff:/i, "");
  return cleaned || null;
}

export function clientIp(
  headers: Headers | NextRequest["headers"]
): string | null {
  const candidates = [
    headers.get("x-vercel-forwarded-for"),
    headers.get("cf-connecting-ip"),
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for"),
  ];

  for (const raw of candidates) {
    const ip = normalizeIp(raw);
    if (ip && !isPrivateOrInvalidIp(ip)) {
      return ip;
    }
  }
  return null;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 3500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function checkProxyCheck(ip: string): Promise<VpnCheckResult | null> {
  const key = process.env.PROXYCHECK_API_KEY?.trim();
  const params = new URLSearchParams({
    vpn: "1",
    asn: "1",
    risk: "1",
  });
  if (key) params.set("key", key);

  const url = `https://proxycheck.io/v2/${encodeURIComponent(ip)}?${params.toString()}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) return null;

  const data = (await res.json()) as Record<string, unknown>;
  if (data.status !== "ok" && data.status !== "warning") return null;

  const entry = data[ip] as
    | {
        proxy?: string;
        type?: string;
        risk?: number;
      }
    | undefined;
  if (!entry) return null;

  const isProxy = entry.proxy === "yes";
  const risk = typeof entry.risk === "number" ? entry.risk : 0;
  const blocked = isProxy || risk >= 66;

  return {
    ip,
    blocked,
    checked: true,
    provider: "proxycheck.io",
    reason: blocked
      ? `vpn_or_proxy_detected (${entry.type || "proxy"}, risk=${risk})`
      : null,
  };
}

async function checkIpApi(ip: string): Promise<VpnCheckResult | null> {
  const url = `https://ipwho.is/${encodeURIComponent(ip)}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) return null;

  const data = (await res.json()) as {
    success?: boolean;
    security?: {
      vpn?: boolean;
      proxy?: boolean;
      tor?: boolean;
      hosting?: boolean;
    };
  };

  if (data.success === false || !data.security) return null;

  const { vpn, proxy, tor, hosting } = data.security;
  const blocked = Boolean(vpn || proxy || tor || hosting);

  return {
    ip,
    blocked,
    checked: true,
    provider: "ipwho.is",
    reason: blocked
      ? `detected_${[
          vpn ? "vpn" : null,
          proxy ? "proxy" : null,
          tor ? "tor" : null,
          hosting ? "hosting" : null,
        ]
          .filter(Boolean)
          .join("+")}`
      : null,
  };
}

export async function detectVpn(ip: string | null): Promise<VpnCheckResult> {
  const failClosed = process.env.VPN_FAIL_CLOSED !== "false";
  const cleanIp = normalizeIp(ip);

  if (isPrivateOrInvalidIp(cleanIp)) {
    return {
      ip: cleanIp,
      blocked: failClosed,
      checked: false,
      provider: "local",
      reason: failClosed ? "missing_or_private_ip" : null,
    };
  }

  const providers = [checkProxyCheck, checkIpApi];
  let anySucceeded = false;

  for (const check of providers) {
    try {
      const result = await check(cleanIp!);
      if (result) {
        anySucceeded = true;
        if (result.blocked) {
          return result;
        }
      }
    } catch {
      // Try next provider
    }
  }

  if (anySucceeded) {
    return {
      ip: cleanIp,
      blocked: false,
      checked: true,
      provider: "multi",
      reason: null,
    };
  }

  return {
    ip: cleanIp,
    blocked: failClosed,
    checked: false,
    provider: "fallback",
    reason: failClosed ? "vpn_check_unavailable" : null,
  };
}
