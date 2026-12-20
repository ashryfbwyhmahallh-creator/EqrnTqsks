"use client";

import { useEffect, useMemo, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { Skeleton } from "@/components/ui/Skeleton";

interface OfferConfigResponse {
  tracking_id?: string | null;
  subid?: string | null;
  script_src?: string | null;
  offer_url?: string | null;
  available?: boolean;
  message?: string | null;
  error?: string | null;
}

interface OfferState {
  trackingId: string;
  scriptSrc: string;
  available: boolean;
  message: string | null;
}

const CPAGRIP_WALL_ID = "1923527";
const DEFAULT_SCRIPT_SRC = `https://filestrue.com/script_include.php?id=${CPAGRIP_WALL_ID}`;

/**
 * Validates and resolves the CPAGrip script URL with tracking_id appended safely.
 */
function resolveCpagripScriptUrl(rawSrc: string | null | undefined, trackingId: string): string {
  const candidate = (rawSrc || DEFAULT_SCRIPT_SRC).trim();

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:") {
      return DEFAULT_SCRIPT_SRC;
    }
    if (trackingId && !url.searchParams.has("tracking_id")) {
      url.searchParams.set("tracking_id", trackingId);
    }
    return url.toString();
  } catch {
    const separator = DEFAULT_SCRIPT_SRC.includes("?") ? "&" : "?";
    return trackingId
      ? `${DEFAULT_SCRIPT_SRC}${separator}tracking_id=${encodeURIComponent(trackingId)}`
      : DEFAULT_SCRIPT_SRC;
  }
}

/**
 * Builds the HTML document loaded inside the iframe for the CPAGrip offerwall script,
 * including a runtime fixer for escaped HTML icon strings and broken images.
 */
function buildCpagripSrcDoc(trackingId: string, rawScriptSrc: string | null | undefined): string {
  const scriptUrl = resolveCpagripScriptUrl(rawScriptSrc, trackingId);
  const safeSrcAttr = scriptUrl.replace(/"/g, "&quot;");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        min-height: 100%;
        background: #0f0b1e;
        color: #ffffff;
        font-family: system-ui, -apple-system, sans-serif;
      }
      img.cpa-fallback-icon {
        width: 48px;
        height: 48px;
        border-radius: 10px;
        object-fit: cover;
        background: rgba(124, 58, 237, 0.25);
        display: inline-block;
      }
    </style>
    <script type="text/javascript" src="${safeSrcAttr}"></script>
  </head>
  <body>
    <script>
      (function repairCpagripOfferwall() {
        var FALLBACK_SVG =
          "data:image/svg+xml;utf8," +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#251b47"/><path d="M20 34l8 8 16-18" fill="none" stroke="#a78bfa" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
          );

        function attachImageGuards(img) {
          if (!img || img.dataset.cpaGuarded === "1") return;
          img.dataset.cpaGuarded = "1";

          var src = img.getAttribute("src") || "";
          if (src.indexOf("http://") === 0) {
            src = "https://" + src.slice(7);
            img.setAttribute("src", src);
          }
          img.classList.add("cpa-fallback-icon");

          img.addEventListener("error", function () {
            if (img.dataset.cpaFallbackDone === "1") return;
            img.dataset.cpaFallbackDone = "1";
            img.src = FALLBACK_SVG;
          });

          if (img.complete && img.naturalWidth === 0) {
            img.dataset.cpaFallbackDone = "1";
            img.src = FALLBACK_SVG;
          }
        }

        function unescapeIconTextNodes() {
          var walker = document.createTreeWalker(
            document.body || document.documentElement,
            NodeFilter.SHOW_TEXT,
            null
          );
          var textNodes = [];
          var current;
          while ((current = walker.nextNode())) {
            var val = current.nodeValue || "";
            if (val.indexOf("<img") !== -1 || val.indexOf("&lt;img") !== -1 || val.indexOf("src=") !== -1) {
              if (val.indexOf("margin-top") !== -1 || val.indexOf("<div") !== -1 || val.indexOf("<img") !== -1) {
                textNodes.push(current);
              }
            }
          }

          textNodes.forEach(function (node) {
            var parent = node.parentNode;
            if (!parent) return;

            var raw = (node.nodeValue || "")
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">")
              .replace(/&quot;/g, '"')
              .replace(/&#39;/g, "'");

            var match = raw.match(/src=['"]([^'"]+)['"]/i);
            var wrapper = document.createElement("div");
            wrapper.style.marginTop = "5px";

            var img = document.createElement("img");
            var url = match ? match[1] : "";
            if (url.indexOf("http://") === 0) {
              url = "https://" + url.slice(7);
            }
            img.src = url || FALLBACK_SVG;
            attachImageGuards(img);

            wrapper.appendChild(img);
            parent.replaceChild(wrapper, node);
          });
        }

        function scan() {
          unescapeIconTextNodes();
          document.querySelectorAll("img").forEach(attachImageGuards);
        }

        var observer = new MutationObserver(function () {
          scan();
        });

        observer.observe(document.documentElement, {
          childList: true,
          subtree: true,
          characterData: true,
        });

        window.addEventListener("load", function () {
          scan();
          setTimeout(scan, 800);
          setTimeout(scan, 2200);
          setTimeout(scan, 4500);
        });
      })();
    </script>
  </body>
</html>`;
}

export default function OffersPage() {
  const [config, setConfig] = useState<OfferState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadConfig() {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`/api/offers/config?r=${reloadKey}`, { cache: "no-store" });
        const json = (await res.json()) as OfferConfigResponse;

        if (!active) return;

        if (res.status === 403 || json?.available !== true) {
          setConfig({
            trackingId: "",
            scriptSrc: "",
            available: false,
            message:
              json?.message ??
              "Offers are unavailable on this connection (VPN/Proxy detected).",
          });
          return;
        }

        const resolvedTrackingId =
          typeof json?.tracking_id === "string" && json.tracking_id.trim()
            ? json.tracking_id.trim()
            : typeof json?.subid === "string"
              ? json.subid.trim()
              : "";

        const resolvedScriptSrc =
          typeof json?.script_src === "string" && json.script_src.trim()
            ? json.script_src.trim()
            : typeof json?.offer_url === "string" && json.offer_url.trim()
              ? json.offer_url.trim()
              : DEFAULT_SCRIPT_SRC;

        setConfig({
          trackingId: resolvedTrackingId,
          scriptSrc: resolvedScriptSrc,
          available: Boolean(resolvedTrackingId),
          message:
            typeof json?.message === "string"
              ? json.message
              : resolvedTrackingId
                ? null
                : "Missing tracking identifier for offers.",
        });
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load offers");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadConfig();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const cpagripSrcDoc = useMemo(() => {
    if (!config?.available || !config.trackingId) return "";
    return buildCpagripSrcDoc(config.trackingId, config.scriptSrc);
  }, [config]);

  const isAvailable = Boolean(config?.available && config?.trackingId && cpagripSrcDoc);

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-white">Earn Points</h1>
        <p className="mt-1 text-white/60">
          Complete CPA offers globally. Rewards are credited automatically.
        </p>

        {error && (
          <div className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="mt-6">
          {loading ? (
            <Skeleton className="h-[420px] w-full" />
          ) : !isAvailable ? (
            <div className="rounded-2xl border border-brand-border bg-brand-card p-8 text-center">
              <p className="text-lg font-semibold text-white">Offers unavailable right now</p>
              <p className="mt-2 text-sm text-white/60">
                {config?.message ??
                  "Please disable any VPN/Proxy and refresh the page to access offers."}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-brand-border bg-brand-card">
              <div className="flex items-center justify-between border-b border-brand-border px-4 py-3">
                <span className="text-sm text-white/60">CPAgrip Offerwall</span>
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="rounded-lg bg-brand-purple px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-purple-dark"
                >
                  Refresh Offers
                </button>
              </div>
              <iframe
                key={`${config?.trackingId}-${reloadKey}`}
                title="CPAgrip Offerwall"
                srcDoc={cpagripSrcDoc}
                referrerPolicy="no-referrer-when-downgrade"
                className="h-[680px] w-full border-0 bg-[#0f0b1e]"
              />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
