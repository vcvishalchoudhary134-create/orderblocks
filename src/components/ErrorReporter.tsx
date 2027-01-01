"use client";

import { useEffect } from "react";

// Sends errors from the browser to /api/issues, so they show on the admin page with the server's.
// At most 5 per page, and noise from browser extensions is left out.
// WebViewJavascriptBridge: code that some phone apps add to pages opened inside them.
// AbortError: a request cancelled on purpose (a popup closed, the page moved on), not a fault.
const NOISE = /ResizeObserver loop|chrome-extension:|moz-extension:|^Script error\.?$|Load failed|Failed to fetch|NetworkError|AbortError|signal is aborted|WebViewJavascriptBridge/i;

// A rejection that is not an Error (Razorpay, for one, rejects with plain objects): its message or its JSON,
// instead of "[object Object]".
const describe = (r: unknown) => {
  if (r instanceof Error) return r.message;
  if (r && typeof r === "object") {
    const o = r as { message?: unknown; description?: unknown; error?: { description?: unknown } };
    const text = o.message ?? o.description ?? o.error?.description;
    if (typeof text === "string" && text) return text;
    try {
      return JSON.stringify(r).slice(0, 300);
    } catch {}
  }
  return String(r);
};

export default function ErrorReporter() {
  useEffect(() => {
    let sent = 0;
    const send = (message: string, stack = "") => {
      if (!message || NOISE.test(message) || NOISE.test(stack) || sent >= 5) return;
      sent++;
      const body = JSON.stringify({ message: message.slice(0, 300), path: location.pathname, stack: stack.split("\n").slice(0, 4).join(" | ").slice(0, 600) });
      if (!navigator.sendBeacon?.("/api/issues", new Blob([body], { type: "application/json" })))
        void fetch("/api/issues", { method: "POST", body, keepalive: true }).catch(() => {});
    };
    const onError = (e: ErrorEvent) => send(e.message, e.error?.stack ?? `${e.filename}:${e.lineno}`);
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason;
      if (r instanceof DOMException && r.name === "AbortError") return;
      send(describe(r), r instanceof Error ? (r.stack ?? "") : "");
    };
    addEventListener("error", onError);
    addEventListener("unhandledrejection", onRejection);
    return () => {
      removeEventListener("error", onError);
      removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
