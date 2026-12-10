"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import { readTicket, sendTicketReply } from "@/app/actions";
import { Icon } from "./Feedback";

type Msg = { id: number; author: "user" | "admin"; message: string; created_at: number };

const SEND = "M4 12l16-8-6 16-2.5-6.5zM11.5 13.5L20 4";
const time = (ms: number) =>
  new Date(ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// A support ticket as a chat: your messages on the right, the other side on the left, a box to write at the bottom.
// The same component serves the user (side "user") and the admin panel (side "admin").
export default function TicketChat({ ticket, side, messages, closed, them }: {
  ticket: number; side: "user" | "admin"; messages: Msg[]; closed: boolean; them: string;
}) {
  const router = useRouter();
  const [result, action, pending] = useActionState(sendTicketReply, null);
  const form = useRef<HTMLFormElement>(null);
  const end = useRef<HTMLDivElement>(null);

  // Opening the chat marks the other side's messages as read.
  useEffect(() => {
    // Then the bell and the Support count in the app bar check again.
    void readTicket(ticket, side).then(() => dispatchEvent(new Event("ob-support")));
  }, [ticket, side, messages.length]);
  // New replies show up without a reload.
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 15_000);
    return () => clearInterval(t);
  }, [router]);
  // Braces matter: newer browsers return a Promise from scrollIntoView, and React would take it for a cleanup.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);
  useEffect(() => {
    if (result?.ok) form.current?.reset();
  }, [result]);

  return (
    <div className="flex h-[min(70vh,640px)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0b1014]/80">
      <ol className="flex-1 space-y-3 overflow-y-auto p-4 [scrollbar-width:thin]" aria-label="Messages">
        {messages.map((m) => {
          const mine = m.author === side;
          const who = mine ? "You" : m.author === "admin" ? "OrderBlocks team" : them;
          return (
            <li key={`${m.author}-${m.id}`} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`flex max-w-[80%] gap-2 ${mine ? "flex-row-reverse" : ""}`}>
                {!mine && (
                  <span aria-hidden className={`mt-5 grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-bold ${m.author === "admin" ? "bg-accent text-page" : "bg-white/10 text-ink"}`}>
                    {m.author === "admin" ? "OB" : them[0]?.toUpperCase()}
                  </span>
                )}
                <div>
                  <p className={`mb-1 text-[11px] text-muted ${mine ? "text-right" : ""}`}>{who} · {time(m.created_at)}</p>
                  <p className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    mine ? "rounded-tr-sm bg-accent/15 text-ink ring-1 ring-accent/30" : "rounded-tl-sm bg-white/[0.06] ring-1 ring-white/10"
                  }`}>{m.message}</p>
                </div>
              </div>
            </li>
          );
        })}
        {messages.length === 1 && side === "user" && (
          <li className="py-2 text-center text-xs text-muted">We usually reply within a day. You&apos;ll see a red dot on the bell at the top when we do.</li>
        )}
        <div ref={end} />
      </ol>

      <form ref={form} action={action} className="border-t border-white/10 bg-white/[0.02] p-3">
        <input type="hidden" name="ticket" value={ticket} />
        <input type="hidden" name="side" value={side} />
        {closed && <p className="mb-2 text-xs text-muted">This ticket is closed. Sending a message opens it again.</p>}
        {result && !result.ok && <p role="alert" className="mb-2 text-xs text-bear">{result.text}</p>}
        <div className="flex items-end gap-2">
          <textarea
            name="message" rows={1} required maxLength={2000} placeholder="Write a message…" aria-label="Message"
            onKeyDown={(e) => {
              // Enter sends, Shift+Enter starts a new line.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                form.current?.requestSubmit();
              }
            }}
            className="field mt-0 max-h-40 min-h-11 flex-1 resize-none [field-sizing:content]"
          />
          <button disabled={pending} aria-label="Send" title="Send (Enter)"
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-accent text-page transition hover:brightness-110 disabled:opacity-50">
            <Icon d={SEND} size={18} />
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-muted">Enter to send · Shift + Enter for a new line</p>
      </form>
    </div>
  );
}

