"use client";

import { startTransition, useActionState } from "react";
import type { Message } from "@/app/actions";

export default function ActionForm({ action, button, className, children }: {
  action: (previous: Message, form: FormData) => Promise<Message>;
  button: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [message, run, pending] = useActionState(action, null);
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
