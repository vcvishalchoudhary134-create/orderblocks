"use client";

import { useEffect, useRef, useState } from "react";
import { suggestSeen } from "@/app/actions";
import { FeedbackForm, Icon, ICONS, KINDS } from "./Feedback";

// Coming back to Home from the browser's history reuses the old page, which would open the popup again.
let closed = false;

// Shown once per account on Home, after onboarding: tells people they can suggest a feature. Closing it is enough.
// Sending an idea refreshes the page, after which `show` is false: what is already open stays until it is closed.
export default function SuggestPopup({ show }: { show: boolean }) {
  const [view, setView] = useState<"wait" | "ask" | "form" | "gone">("wait");
  const ref = useRef<HTMLDialogElement>(null);

  // Opens shortly after the page, once the cookie choice is made and nothing else is open.
  useEffect(() => {
    if (closed || !show) return;
    const timer = setInterval(() => {
      if (!document.cookie.includes("ob_consent=") || document.querySelector("dialog[open]")) return;
      clearInterval(timer);
      setView("ask");
    }, 1500);
    return () => clearInterval(timer);
  }, [show]);
  useEffect(() => {
    if (view !== "ask" || !ref.current || ref.current.open) return;
    ref.current.showModal();
    // Otherwise the browser focuses the cross, with a ring around it.
    ref.current.focus();
  }, [view]);

  const leave = (to: "form" | "gone") => {
    closed = true;
    void suggestSeen().catch(() => {});
    setView(to);
  };

  if (view === "form") return <FeedbackForm start="feature" onClose={() => setView("gone")} />;
  if (view !== "ask") return null;
  return (
    <dialog
      ref={ref} tabIndex={-1} onClose={() => leave("gone")} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} aria-labelledby="suggest-title"
      className="m-auto w-[min(420px,92vw)] max-w-none rounded-xl border border-white/10 bg-[#0b1014] p-0 text-ink shadow-2xl outline-none backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="relative px-6 pb-6 pt-8 text-center">
        <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="absolute right-3 top-3 grid size-9 cursor-pointer place-items-center rounded-md text-muted hover:bg-white/5 hover:text-ink">
          <Icon d={ICONS.close} size={18} />
        </button>
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-accent/15 text-accent"><Icon d={KINDS[0][2]} size={26} /></span>
        <h2 id="suggest-title" className="mt-4 font-display text-xl font-bold">Is something missing?</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Tell us which feature you would like in OrderBlocks. You can also do it later from <b className="text-ink">Suggest a feature</b> in the menu.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button type="button" onClick={() => leave("form")} className="btn w-full py-2.5 text-sm">Suggest a feature</button>
          <button type="button" onClick={() => ref.current?.close()} className="w-full cursor-pointer rounded-lg py-2.5 text-sm text-muted hover:text-ink">Not now</button>
        </div>
      </div>
    </dialog>
  );
}
