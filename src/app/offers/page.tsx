"use client";

import { useEffect, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { Skeleton } from "@/components/ui/Skeleton";

interface OfferConfig {
trackingId: string;
scriptSrc: string;
available: boolean;
message: string | null;
}

const CPAGRIP_WALL_ID = "1923527";

function buildCpagripSrcDoc(uid: string, scriptSrc?: string): string {
const fallbackSrc =
"https://filestrue.com/script_include.php?id=" +
encodeURIComponent(CPAGRIP_WALL_ID);
const baseUrl =
scriptSrc && scriptSrc.trim().length > 0 ? scriptSrc.trim() : fallbackSrc;
const separator = baseUrl.includes("?") ? "&" : "?";
const finalScriptUrl = uid
? baseUrl + separator + "tracking_id=" + encodeURIComponent(uid)
: baseUrl;

return [
"",
'',
"",
'',
'',
"",
'',
"",
"",
"",
].join("\n");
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
    const json = await res.json();

    const trackingId =
      typeof json?.tracking_id === "string" && json.tracking_id.trim()
        ? json.tracking_id.trim()
        : typeof json?.subid === "string" && json.subid.trim()
          ? json.subid.trim()
          : "";

    const fallbackSrc =
      "https://filestrue.com/script_include.php?id=" +
      encodeURIComponent(CPAGRIP_WALL_ID);

    const scriptSrc =
      typeof json?.script_src === "string" && json.script_src.trim()
        ? json.script_src.trim()
        : fallbackSrc;

    if (res.status === 403 || json?.available === false) {
      if (active) {
        setConfig({
          trackingId: "",
          scriptSrc,
          available: false,
          message:
            typeof json?.message === "string" && json.message.trim()
              ? json.message
              : "Offers are unavailable on this connection (VPN/Proxy detected).",
        });
      }
      return;
    }

    if (!res.ok) {
      throw new Error(
        typeof json?.error === "string"
          ? json.error
          : typeof json?.message === "string"
            ? json.message
            : "Failed to load offers"
      );
    }

    if (active) {
      setConfig({
        trackingId,
        scriptSrc,
        available: Boolean(json?.available ?? true),
        message: typeof json?.message === "string" ? json.message : null,
      });
    }
  } catch (e) {
    if (active) {
      setError(e instanceof Error ? e.message : "Failed to load offers");
    }
  } finally {
    if (active) {
      setLoading(false);
    }
  }
})();

return () => {
  active = false;
};


}, []);

const cpagripSrcDoc =
config?.available && config?.trackingId
? buildCpagripSrcDoc(config.trackingId, config.scriptSrc)
: "";

return (
<>

Earn Points

Complete CPA offers globally. Rewards are credited automatically.

{error && (

)}
