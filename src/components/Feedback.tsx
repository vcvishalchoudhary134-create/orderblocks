"use client";

import { usePathname } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { sendFeedback } from "@/app/actions";

const KINDS = [
  ["feature", "Suggest a feature", "M12 3a6 6 0 0 0-4 10.5V17h8v-3.5A6 6 0 0 0 12 3zM9 21h6"],
  ["issue", "Report an issue", "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"],
  ["general", "General feedback", "M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"],
] as const;

// Opens a form for an idea, an issue or a rating. Issues and "bad" verdicts become tickets.
// `text`: classes for the label, so it can fade in with the sidebar.
export default function Feedback({ className, text = "" }: { className: string; text?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className={className}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
          <path d={KINDS[0][2]} />
        </svg>
        <span className={`whitespace-nowrap ${text}`}>Suggest a feature</span>
      </button>
      {open && <Form onClose={() => setOpen(false)} />}
    </>
  );
}

function Form({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const page = usePathname();
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("feature");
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
          <span className="grid size-14 place-items-center rounded-full bg-bull/15 text-2xl text-bull shadow-[0_0_30px_-6px_var(--bull)]">✓</span>
          <p className="text-lg font-semibold">{message.text}</p>
          <button onClick={() => ref.current?.close()} className="btn mt-2 px-6 py-2 text-sm">Done</button>
        </div>
      ) : (
        <form action={action} className="space-y-5 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Help us improve OrderBlocks</h2>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="grid size-8 cursor-pointer place-items-center rounded-md text-muted hover:bg-white/5 hover:text-ink">✕</button>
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
                    className={`cursor-pointer text-2xl leading-none transition hover:scale-110 ${n <= rating ? "text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,.6)]" : "text-white/15"}`}
                  >
                    ★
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
                    className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-sm transition ${
                      mood === m
                        ? m === "good" ? "border-bull/60 bg-bull/15 text-bull" : "border-bear/60 bg-bear/15 text-bear"
                        : "border-white/10 text-muted hover:text-ink"
                    }`}
                  >
                    {m === "good" ? "👍 Good" : "👎 Bad"}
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
              <span aria-hidden>🎫</span> This opens a support ticket. We&apos;ll follow up by email.
            </p>
          )}
          {message && !message.ok && <p role="alert" className="text-sm text-bear">{message.text}</p>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => ref.current?.close()} className="cursor-pointer rounded-lg border border-white/10 px-4 py-2 text-sm text-muted hover:text-ink">Cancel</button>
            <button disabled={pending} className="btn px-5 py-2 text-sm disabled:opacity-60">{pending ? "Sending…" : ticket ? "Open ticket" : "Send"}</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
