"use client";

import { useEffect, useRef } from "react";

export function AdsterraBanner320x50() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = "";

    const configScript = document.createElement("script");
    configScript.type = "text/javascript";
    configScript.text = `
      atOptions = {
        'key' : '2741a1253904c21ac60a2e898a566986',
        'format' : 'iframe',
        'height' : 50,
        'width' : 320,
        'params' : {}
      };
    `;

    const invokeScript = document.createElement("script");
    invokeScript.type = "text/javascript";
    invokeScript.async = true;
    invokeScript.setAttribute("data-cfasync", "false");
    invokeScript.src = "https://bauval.org/22/2741a1253904c21ac60a2e898a566986";

    container.appendChild(configScript);
    container.appendChild(invokeScript);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        height: "58px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(10, 10, 15, 0.9)",
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        ref={containerRef}
        style={{
          width: "320px",
          height: "50px",
        }}
      />
    </div>
  );
}