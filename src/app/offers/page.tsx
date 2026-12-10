"use client";
import { useEffect, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { Skeleton } from "@/components/ui/Skeleton";

interface OfferConfig {
  subid: string;
  available: boolean;
  message: string | null;
}

type ActiveTab = "cpagrip" | "passive";

const CPAGRIP_WALL_ID = "1923527";
const ANDROID_APK_URL = "/app-debug.apk";

const buildCpagripSrcDoc = (uid: string) => {
  const scriptUrl = `https://filestrue.com/script_include.php?id=${CPAGRIP_WALL_ID}&tracking_id=${encodeURIComponent(uid)}`;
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
    </style>
    <script type="text/javascript" src="${scriptUrl}"></script>
  </head>
  <body></body>
</html>`;
};

export default function OffersPage() {
  const [config, setConfig] = useState<OfferConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("cpagrip");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/offers/config");
        const json = await res.json();
        if (res.status === 403 || (json && json.available === false)) {
          if (active) {
            setConfig({
              subid: "",
              available: false,
              message:
                json?.message ??
                "Offers are unavailable on this connection (VPN/Proxy detected).",
            });
          }
          return;
        }
        if (!res.ok) throw new Error(json.error ?? "Failed to load offers");
        if (active) {
          setConfig({
            subid: typeof json?.subid === "string" ? json.subid : "",
            available: Boolean(json?.available),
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

  const cpagripSrcDoc = config?.subid ? buildCpagripSrcDoc(config.subid) : "";

  return (
    <>
      <NavBar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-white">Earn Points</h1>
        <p className="mt-1 text-white/60">
          Choose your preferred way to earn Points globally. Rewards are credited automatically.
        </p>

        <div className="mt-6 flex flex-wrap gap-2 border-b border-brand-border pb-4">
          <button
            type="button"
            onClick={() => setActiveTab("cpagrip")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "cpagrip"
                ? "bg-brand-purple text-white"
                : "bg-brand-card text-white/70 hover:text-white"
            }`}
          >
            🔥 CPA Offers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("passive")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "passive"
                ? "bg-brand-purple text-white"
                : "bg-brand-card text-white/70 hover:text-white"
            }`}
          >
            📱 Passive Income App
          </button>
        </div>

        {error && (
          <div className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="mt-6">
          {loading ? (
            <Skeleton className="h-[420px] w-full" />
          ) : !config?.available || !config?.subid ? (
            <div className="rounded-2xl border border-brand-border bg-brand-card p-8 text-center">
              <p className="text-lg font-semibold text-white">Offers unavailable right now</p>
              <p className="mt-2 text-sm text-white/60">
                {config?.message ??
                  "Please disable any VPN/Proxy and refresh the page to access offers."}
              </p>
            </div>
          ) : (
            <>
              {activeTab === "cpagrip" && (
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
                    key={reloadKey}
                    srcDoc={cpagripSrcDoc}
                    title="CPAgrip Offers"
                    className="h-[75vh] min-h-[540px] w-full border-0"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
                  />
                </div>
              )}

              {activeTab === "passive" && (
                <div className="rounded-2xl border border-brand-border bg-brand-card p-8 text-center">
                  <h2 className="text-xl font-bold text-white">Earn Passive Income (Android App)</h2>
                  <p className="mx-auto mt-2 max-w-lg text-sm text-white/60">
                    Share your unused internet bandwidth safely in the background and earn Points automatically 24/7.
                  </p>
                  <div className="mt-6 inline-block rounded-xl border border-brand-border bg-black/30 px-4 py-3 text-xs text-white/70">
                    Your Account Link ID:{" "}
                    <span className="font-mono text-brand-purple">{config.subid}</span>
                  </div>
                  <div className="mt-6">
                    <a
                      href={ANDROID_APK_URL}
                      download="app-debug.apk"
                      className="inline-block rounded-xl bg-brand-purple px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-purple-dark"
                    >
                      Download Android APK
                    </a>
                    <p className="mt-2 text-xs text-white/40">
                      Install the APK on your Android device and enter your Account Link ID above to start earning.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
