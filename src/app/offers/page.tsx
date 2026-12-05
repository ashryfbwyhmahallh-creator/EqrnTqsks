"use client";
import { useEffect, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { Skeleton } from "@/components/ui/Skeleton";

interface OfferConfig {
  subid: string;
  offerwall_url: string | null;
  available: boolean;
  message: string | null;
}

type ActiveTab = "cpagrip" | "captcha" | "passive";

const CPAGRIP_WALL_ID = "1923420";

const buildCpagripUrl = (uid: string) => {
  const base = "https://www.cpagrip.com/view.php";
  const query = new URLSearchParams({
    id: CPAGRIP_WALL_ID,
    tracking_id: uid,
  });
  return `${base}?${query.toString()}`;
};

export default function OffersPage() {
  const [config, setConfig] = useState<OfferConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("cpagrip");

  const [captcha, setCaptcha] = useState<{ id: string; image: string } | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [captchaMsg, setCaptchaMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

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
              offerwall_url: null,
              available: false,
              message:
                json?.message ??
                "Offers are unavailable on this connection (VPN/Proxy detected).",
            });
          }
          return;
        }
        if (!res.ok) throw new Error(json.error ?? "Failed to load offers");
        if (active) setConfig(json);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Failed to load offers");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fetchCaptcha = async () => {
    setCaptchaLoading(true);
    setCaptchaMsg(null);
    setCaptchaAnswer("");
    try {
      const res = await fetch("/api/captcha");
      const data = await res.json();
      if (data.success) {
        setCaptcha({ id: data.captcha_id, image: data.image });
      } else {
        setCaptchaMsg({ type: "err", text: data.message });
      }
    } catch {
      setCaptchaMsg({ type: "err", text: "Error loading captcha" });
    } finally {
      setCaptchaLoading(false);
    }
  };

  const submitCaptcha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captcha || !captchaAnswer.trim()) return;
    setCaptchaLoading(true);
    try {
      const res = await fetch("/api/captcha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ captcha_id: captcha.id, answer: captchaAnswer }),
      });
      const data = await res.json();
      if (data.success) {
        setCaptchaMsg({ type: "ok", text: data.message });
        setTimeout(() => fetchCaptcha(), 1200);
      } else {
        setCaptchaMsg({ type: "err", text: data.message });
        setCaptchaLoading(false);
      }
    } catch {
      setCaptchaMsg({ type: "err", text: "Verification failed" });
      setCaptchaLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "captcha" && !captcha && config?.subid) {
      fetchCaptcha();
    }
  }, [activeTab, captcha, config?.subid]);

  const cpagripUrl = config?.subid
    ? config.offerwall_url || buildCpagripUrl(config.subid)
    : "";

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
            onClick={() => setActiveTab("captcha")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "captcha"
                ? "bg-brand-purple text-white"
                : "bg-brand-card text-white/70 hover:text-white"
            }`}
          >
            ⌨️ Solve Captchas (Global)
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
                    <a
                      href={cpagripUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-brand-purple px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-purple-dark"
                    >
                      Open in New Tab
                    </a>
                  </div>
                  <iframe
                    src={cpagripUrl}
                    title="CPAgrip Offers"
                    className="h-[75vh] min-h-[540px] w-full"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
                  />
                </div>
              )}

              {activeTab === "captcha" && (
                <div className="mx-auto max-w-md rounded-2xl border border-brand-border bg-brand-card p-6 text-center">
                  <h2 className="text-lg font-bold text-white">Solve Captcha & Earn</h2>
                  <p className="mt-1 text-xs text-white/60">
                    Type the characters shown in the image below. Unlimited tasks available worldwide!
                  </p>

                  {captchaMsg && (
                    <div
                      className={`mt-4 rounded-lg px-3 py-2 text-xs font-medium ${
                        captchaMsg.type === "ok"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-red-500/20 text-red-300"
                      }`}
                    >
                      {captchaMsg.text}
                    </div>
                  )}

                  <div className="mt-6 flex min-h-[90px] items-center justify-center rounded-xl border border-brand-border bg-black/40 p-4">
                    {captchaLoading && !captcha ? (
                      <span className="text-sm text-white/50">Loading task...</span>
                    ) : captcha ? (
                      <img
                        src={`data:image/png;base64,${captcha.image}`}
                        alt="Captcha"
                        className="max-h-20 rounded"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={fetchCaptcha}
                        className="rounded-lg bg-brand-purple px-4 py-2 text-xs font-semibold text-white"
                      >
                        Load Captcha
                      </button>
                    )}
                  </div>

                  <form onSubmit={submitCaptcha} className="mt-4 space-y-3">
                    <input
                      type="text"
                      value={captchaAnswer}
                      onChange={(e) => setCaptchaAnswer(e.target.value)}
                      placeholder="Enter text here..."
                      className="w-full rounded-xl border border-brand-border bg-black/30 px-4 py-2.5 text-center text-white focus:border-brand-purple focus:outline-none"
                      disabled={captchaLoading || !captcha}
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={captchaLoading || !captcha || !captchaAnswer.trim()}
                        className="flex-1 rounded-xl bg-brand-purple py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-dark disabled:opacity-50"
                      >
                        {captchaLoading ? "Checking..." : "Submit Answer"}
                      </button>
                      <button
                        type="button"
                        onClick={fetchCaptcha}
                        disabled={captchaLoading}
                        className="rounded-xl border border-brand-border px-4 py-2.5 text-sm text-white/70 hover:text-white"
                      >
                        Skip
                      </button>
                    </div>
                  </form>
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
                      href="/EarnTasks.apk"
                      className="inline-block rounded-xl bg-brand-purple px-6 py-3 text-sm font-bold text-white hover:bg-brand-purple-dark"
                    >
                      Download Android App (APK)
                    </a>
                    <p className="mt-2 text-xs text-white/40">
                      Install the app, log in with your EarnTasks account, and enable background sharing.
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
