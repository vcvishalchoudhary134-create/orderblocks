"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { sendFeedback } from "@/app/actions";

export const KINDS = [
  ["feature", "Suggest a feature", "M12 3a6 6 0 0 0-4 10.5V17h8v-3.5A6 6 0 0 0 12 3zM9 21h6"],
  ["issue", "Report an issue", "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"],
  ["general", "General feedback", "M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"],
] as const;

// Line icons, drawn like the rest of the app (no emoji).
export const ICONS = {
  star: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z",
  up: "M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2.9 1.9L13.5 9H19a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7",
  down: "M7 13V4H4v9zM7 13l4 8a2 2 0 0 0 2.9-1.9l-.4-4.1H19a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.8 4H7",
  ticket: "M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4zM14 6v12",
  check: "M5 12.5l4.5 4.5L19 7.5",
  close: "M6 6l12 12M18 6L6 18",
};
export function Icon({ d, size = 16, fill = false, className = "" }: { d: string; size?: number; fill?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden>
      <path d={d} />
    </svg>
  );
}

// Opens a form for an idea, an issue or a rating. Issues and "bad" verdicts become tickets.
// `text`: classes for the label, so it can fade in with the sidebar.
export default function Feedback({ className, text = "", label = "Suggest a feature", start = "feature" }: {
  className: string; text?: string; label?: string; start?: (typeof KINDS)[number][0];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={label} className={className}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
          <path d={KINDS.find((k) => k[0] === start)![2]} />
        </svg>
        <span className={`whitespace-nowrap ${text}`}>{label}</span>
      </button>
      {open && <FeedbackForm start={start} onClose={() => setOpen(false)} />}
    </>
  );
}

// The button in a page's header. On phones only its icon shows.
export function SuggestButton() {
  return (
    <Feedback
      className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent transition-colors hover:border-accent/60 hover:bg-accent/15 [&_svg]:size-4"
      text="max-sm:hidden"
    />
  );
}

export function FeedbackForm({ onClose, start }: { onClose: () => void; start: (typeof KINDS)[number][0] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const page = usePathname();
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>(start);
  const [rating, setRating] = useState(0);
  const [mood, setMood] = useState<"good" | "bad" | "">("");
  const [message, action, pending] = useActionState(sendFeedback, null);
  useEffect(() => ref.current?.showModal(), []);
  const ticket = kind === "issue" || mood === "bad";

  return (
    <dialog
      ref={ref} onClose={onClose} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} aria-label="Send feedback"
      className="hud m-auto w-[min(520px,94vw)] max-w-none overflow-hidden rounded-xl border border-white/10 bg-[#0b1014] p-0 text-ink shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm [--hud:var(--color-accent)]"
    >
      {message?.ok ? (
        <div className="grid place-items-center gap-3 px-6 py-12 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-bull/15 text-bull shadow-[0_0_30px_-6px_var(--bull)]"><Icon d={ICONS.check} size={26} /></span>
          <p className="text-lg font-semibold">{message.text}</p>
          <div className="mt-2 flex gap-2">
            {ticket && <Link href="/app/support" className="rounded-lg border border-white/10 px-5 py-2 text-sm text-muted hover:text-ink">Open chat</Link>}
            <button onClick={() => ref.current?.close()} className="btn px-6 py-2 text-sm">Done</button>
          </div>
        </div>
      ) : (
        <form action={action} className="space-y-5 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Help us improve OrderBlocks</h2>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="grid size-8 cursor-pointer place-items-center rounded-md text-muted hover:bg-white/5 hover:text-ink"><Icon d={ICONS.close} /></button>
          </div>
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="rating" value={rating || ""} />
          <input type="hidden" name="mood" value={mood} />
          <input type="hidden" name="page" value={page} />

          <fieldset className="grid grid-cols-3 gap-2">
            <legend className="sr-only">What is it about?</legend>
            {KINDS.map(([id, label, d]) => (
              <button
                key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}
                className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-3 text-xs text-muted transition hover:text-ink aria-pressed:border-accent/50 aria-pressed:bg-accent/10 aria-pressed:text-accent"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
                {label}
              </button>
            ))}
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Rate OrderBlocks</p>
              <div className="flex gap-1" role="radiogroup" aria-label="Rating out of 5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)}
                    className={`cursor-pointer p-0.5 transition hover:scale-110 ${n <= rating ? "text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,.6)]" : "text-white/20 hover:text-white/40"}`}
                  >
                    <Icon d={ICONS.star} size={22} fill={n <= rating} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Your experience</p>
              <div className="flex gap-2">
                {(["good", "bad"] as const).map((m) => (
                  <button
                    key={m} type="button" aria-pressed={mood === m} onClick={() => setMood(mood === m ? "" : m)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm transition ${
                      mood === m
                        ? m === "good" ? "border-bull/60 bg-bull/15 text-bull" : "border-bear/60 bg-bear/15 text-bear"
                        : "border-white/10 text-muted hover:text-ink"
                    }`}
                  >
                    <Icon d={m === "good" ? ICONS.up : ICONS.down} />
                    {m === "good" ? "Good" : "Bad"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              {kind === "feature" ? "Your idea" : kind === "issue" ? "What went wrong?" : "Your feedback"}
            </span>
            <textarea
              name="message" required minLength={5} maxLength={2000} rows={4}
              placeholder={kind === "feature" ? "I'd love it if OrderBlocks could…" : kind === "issue" ? "What did you do, what did you expect, and what happened?" : "Tell us anything."}
              className="w-full resize-y rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm placeholder:text-muted/60"
            />
          </label>

          {ticket && (
            <p className="flex items-start gap-2 rounded-lg border border-amber-300/25 bg-amber-300/[0.07] px-3 py-2 text-xs text-amber-200">
              <Icon d={ICONS.ticket} className="mt-px" /> This opens a support ticket. You can chat with our team about it under Support.
            </p>
          )}
          {message && !message.ok && <p role="alert" className="text-sm text-bear">{message.text}</p>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => ref.current?.close()} className="cursor-pointer rounded-lg border border-white/10 px-4 py-2 text-sm text-muted hover:text-ink">Cancel</button>
            <button disabled={pending} className="btn px-5 py-2 text-sm disabled:opacity-60">{pending ? "Submitting…" : "Submit"}</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
