"use client";

import { useEffect, useMemo, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { Skeleton } from "@/components/ui/Skeleton";

interface OfferConfig {
trackingId: string;
scriptSrc: string;
available: boolean;
message: string | null;
}

const CPAGRIP_WALL_ID = "1923527";
const DEFAULT_SCRIPT_HOST = "https://filestrue.com/script_include.php";

/

يبني مستند HTML داخلي للـ iframe لتحميل سكربت CPAGrip مع تمرير معرّف التتبع.
*/
function buildCpagripSrcDoc(uid: string, scriptSrc: string): string {
const safeBase = scriptSrc || ${DEFAULT_SCRIPT_HOST}?id=${CPAGRIP_WALL_ID};
let finalUrl = safeBase;

try {
const parsed = new URL(safeBase);
if (!parsed.searchParams.get("id")) {
parsed.searchParams.set("id", CPAGRIP_WALL_ID);
}
parsed.searchParams.set("tracking_id", uid);
finalUrl = parsed.toString();
} catch {
const separator = safeBase.includes("?") ? "&" : "?";
finalUrl = ${safeBase}${separator}id=${CPAGRIP_WALL_ID}&tracking_id=${encodeURIComponent(uid)};
}

return `

`;
}

export default function OffersPage() {
const [config, setConfig] = useState(null);
const [error, setError] = useState(null);
const [loading, setLoading] = useState(true);
const [reloadKey, setReloadKey] = useState(0);

useEffect(() => {
let active = true;

(async () => {
  try {
    const res = await fetch("/api/offers/config", { cache: "no-store" });
    const json = await res.json().catch(() => ({}));

    if (res.status === 403 || json?.available === false) {
      if (active) {
        setConfig({
          trackingId: "",
          scriptSrc: "",
          available: false,
          message:
            typeof json?.message === "string"
              ? json.message
              : "Offers are unavailable on this connection (VPN/Proxy detected).",
        });
      }
      return;
    }

    if (!res.ok) {
      throw new Error(
        typeof json?.error === "string" ? json.error : "Failed to load offers"
      );
    }

    const resolvedUid =
      typeof json?.tracking_id === "string" && json.tracking_id.trim()
        ? json.tracking_id.trim()
        : typeof json?.subid === "string" && json.subid.trim()
          ? json.subid.trim()
          : "";

    const resolvedScriptSrc =
      typeof json?.script_src === "string" && json.script_src.trim()
        ? json.script_src.trim()
        : `${DEFAULT_SCRIPT_HOST}?id=${CPAGRIP_WALL_ID}`;

    if (active) {
      setConfig({
        trackingId: resolvedUid,
        scriptSrc: resolvedScriptSrc,
        available: Boolean(json?.available ?? true),
        message: typeof json?.message === "string" ? json.message : null,
      });
    }
  } catch (e) {
    if (active) {
      setError(e instanceof Error ? e.message : "Failed to load offers");
    }
  } finally {
    if (active) setLoading(false);
  }
})();

return () => {
  active = false;
};


}, []);

const cpagripSrcDoc = useMemo(() => {
if (!config?.available || !config?.trackingId) return "";
return buildCpagripSrcDoc(config.trackingId, config.scriptSrc);
}, [config]);

return (
<>

Earn Points

Choose your preferred way to earn Points globally. Rewards are credited automatically.

{error && (

)}
