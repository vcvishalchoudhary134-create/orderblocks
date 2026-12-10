"use client";

import { useState } from "react";

// Copies text to the clipboard and says so for a moment. Used for errors in the admin log.
export default function CopyButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      // Clipboard blocked (e.g. not https): fall back to a hidden text box.
      const box = document.createElement("textarea");
      box.value = text;
      box.style.position = "fixed";
      box.style.opacity = "0";
      document.body.appendChild(box);
      box.select();
      const ok = document.execCommand("copy");
      box.remove();
      setState(ok ? "done" : "fail");
    }
    setTimeout(() => setState("idle"), 1500);
  }
  return (
    <button type="button" onClick={copy} title={label} aria-label={label}
      className={`rounded-full border border-line px-2.5 py-0.5 text-xs transition-colors ${state === "done" ? "border-bull/50 text-bull" : state === "fail" ? "border-bear/50 text-bear" : "text-muted hover:text-ink"} ${className}`}>
      {state === "done" ? "Copied" : state === "fail" ? "Failed" : label}
    </button>
  );
}
