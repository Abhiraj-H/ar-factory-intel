"use client";

import { useEffect, useState } from "react";
import { registerTwinComponents } from "./register.ts";
import type { AFrameGlobal } from "./register.ts";

// Served from /public so a demo on venue Wi-Fi does not depend on a CDN.
const AFRAME_SRC = "/vendor/aframe-1.6.0.min.js";
const ARJS_SRC = "/vendor/aframe-ar-3.4.7.js";

const loading = new Map<string, Promise<void>>();

function loadScript(src: string) {
  let promise = loading.get(src);
  if (!promise) {
    promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => {
        loading.delete(src);
        reject(new Error(`Could not load ${src}`));
      };
      document.head.appendChild(script);
    });
    loading.set(src, promise);
  }
  return promise;
}

export type AFrameStatus = "loading" | "ready" | "error";

/** Load A-Frame (and AR.js when `ar` is set) once, then register the ForgeSight components. */
export function useAFrame(ar: boolean): AFrameStatus {
  // Readiness is recorded per request, so "ready" for A-Frame alone never counts as ready for AR:
  // a scene created before AR.js loads never gets its AR system.
  const [result, setResult] = useState<{ ar: boolean; status: AFrameStatus }>({ ar, status: "loading" });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadScript(AFRAME_SRC);
      const aframe = (window as typeof window & { AFRAME?: AFrameGlobal }).AFRAME;
      if (!aframe) throw new Error("A-Frame did not initialise");
      registerTwinComponents(aframe);
      if (ar) await loadScript(ARJS_SRC);
    })()
      .then(() => !cancelled && setResult({ ar, status: "ready" }))
      .catch(() => !cancelled && setResult({ ar, status: "error" }));
    return () => {
      cancelled = true;
    };
  }, [ar]);
  return result.ar === ar ? result.status : "loading";
}
