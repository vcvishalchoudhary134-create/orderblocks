"use client";

import { startTransition, useActionState } from "react";
import type { Message } from "@/app/actions";

export default function ActionForm({ action, button, className, children }: {
  action: (previous: Message, form: FormData) => Promise<Message>;
  button: string;
  className?: string;
  children: React.ReactNode;
}) {
  // A reply that is not the server action's (an error page, a timeout, or a new deploy that replaced the code
  // this page was loaded with) used to throw "An unexpected response was received from the server" and break the
  // page. It now shows as a message; Next's own redirects (sign-in done) still go through.
  const [message, run, pending] = useActionState(async (previous: Message, form: FormData): Promise<Message> => {
    try {
      return await action(previous, form);
    } catch (e) {
      if (typeof e === "object" && e && "digest" in e && String(e.digest).startsWith("NEXT_")) throw e;
      return { ok: false, text: "Could not reach the server. Please try again; if this keeps happening, reload the page." };
    }
  }, null);
  return (
    <form
      className={className}
      // Submitting by hand keeps what was typed when the server reports a mistake.
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => run(form));
      }}
    >
      {children}
      <button disabled={pending} className="btn mt-5 w-full">{pending ? "Please wait" : button}</button>
      {message && (
        <p role={message.ok ? "status" : "alert"} className={`mt-3 text-sm ${message.ok ? "text-bull" : "text-bear"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}
