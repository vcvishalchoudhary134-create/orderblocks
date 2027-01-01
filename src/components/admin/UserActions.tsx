"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { deleteUser, editUser } from "@/app/actions";

type Person = { id: number; name: string; email: string; paid_until: number; plus_until: number; full_until: number; paid: boolean; admin: boolean };

// A time as the date it falls on in India, for a date field.
const dateOf = (ms: number) => (ms ? new Date(ms + 19_800_000).toISOString().slice(0, 10) : "");

// The plan running now, as the choice in the Edit window.
const planNow = (u: Person, now: number) => (u.plus_until > now ? "plus" : u.full_until > now ? "pro" : u.paid_until > now ? "starter" : "none");
const PLANS = [["none", "No plan"], ["starter", "Starter"], ["pro", "Pro"], ["plus", "Pro + Telegram"]] as const;

const closeDialog = (e: React.MouseEvent<HTMLButtonElement>) => e.currentTarget.closest("dialog")?.close();

// Edit and Delete for one row of the users list. Each opens a dialog. The user's own page has only the first, for
// the plan.
export default function UserActions({ user, planOnly }: { user: Person; planOnly?: boolean }) {
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <button type="button" onClick={() => setOpen("edit")} aria-label={`Edit ${user.name}`} className={planOnly ? "btn px-4 py-1.5 text-sm" : "btn-quiet text-xs"}>{planOnly ? "Choose plan" : "Edit"}</button>
      {!user.admin && !planOnly && <button type="button" onClick={() => setOpen("delete")} aria-label={`Delete ${user.name}`} className="btn-quiet text-xs text-bear">Delete</button>}
      {open === "edit" && <Edit user={user} onClose={close} />}
      {open === "delete" && <Delete user={user} onClose={close} />}
    </>
  );
}

function Dialog({ title, done, onClose, children }: { title: string; done: boolean; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (done) ref.current?.close();
  }, [done]);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}
      className="m-auto w-[min(440px,94vw)] rounded-xl border border-white/10 bg-[#0b1014] p-5 text-left text-sm text-ink shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </dialog>
  );
}

function Edit({ user, onClose }: { user: Person; onClose: () => void }) {
  const [result, action, pending] = useActionState(editUser, null);
  // Controlled, so a refused save keeps what was typed.
  const [v, setV] = useState(() => {
    const plan = planNow(user, Date.now());
    return { name: user.name, email: user.email, plan: plan as string, until: dateOf({ none: 0, starter: user.paid_until, pro: user.full_until, plus: user.plus_until }[plan]) };
  });
  const give = (days: number) => setV({ ...v, until: dateOf(Date.now() + days * 86_400_000) });
  const field = (name: keyof typeof v) => ({ name, value: v[name], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [name]: e.target.value }), className: "field mt-1 w-full" });
  return (
    <Dialog title="Edit user" done={!!result?.ok} onClose={onClose}>
      <form action={action} className="space-y-3">
          <input type="hidden" name="id" value={user.id} />
          <label className="block text-muted">Name<input {...field("name")} required maxLength={80} /></label>
          <label className="block text-muted">Email<input {...field("email")} type="email" required maxLength={200} /></label>
          <fieldset>
            <legend className="text-muted">Plan</legend>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {PLANS.map(([id, label]) => (
                <label key={id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 ${v.plan === id ? "border-accent bg-accent/10" : "border-line"}`}>
                  <input type="radio" name="plan" value={id} checked={v.plan === id}
                    onChange={() => setV({ ...v, plan: id, until: id === "none" ? "" : v.until || dateOf(Date.now() + 30 * 86_400_000) })} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          {v.plan !== "none" && (
            <div>
              <label className="block text-muted">Ends on<input {...field("until")} type="date" required /></label>
              <div className="mt-1.5 flex gap-1.5">
                {[[30, "30 days"], [90, "90 days"], [365, "1 year"]].map(([days, label]) => (
                  <button key={days} type="button" onClick={() => give(Number(days))} className="btn-quiet text-xs">{label}</button>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted">They sign in with this email. The plan here replaces the one they have; no payment is recorded.</p>
          {result && !result.ok && <p role="alert" className="text-bear">{result.text}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={closeDialog} className="btn-quiet">Cancel</button>
            <button disabled={pending} className="btn px-4 py-1.5 disabled:opacity-60">{pending ? "Saving…" : "Save"}</button>
          </div>
        </form>
    </Dialog>
  );
}

function Delete({ user, onClose }: { user: Person; onClose: () => void }) {
  const [result, action, pending] = useActionState(deleteUser, null);
  const [typed, setTyped] = useState("");
  return (
    <Dialog title="Delete user" done={!!result?.ok} onClose={onClose}>
      <form action={action} className="space-y-3">
          <input type="hidden" name="id" value={user.id} />
          <p><b>{user.name}</b><span className="block break-all text-muted">{user.email}</span></p>
          {user.paid && (
            <p className="rounded-lg border border-amber-300/30 bg-amber-300/10 p-2.5 text-amber-300">
              This user has paid. Deleting does not refund them, and their payments leave the Revenue page. A copy of the payment records is kept in the database.
            </p>
          )}
          <p className="text-muted">This removes their sign-in, plan, journal, watchlist and tickets. It cannot be undone.</p>
          <label className="block text-muted">Type <b className="text-ink">delete</b> to confirm
            <input name="confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="field mt-1 w-full" />
          </label>
          {result && !result.ok && <p role="alert" className="text-bear">{result.text}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={closeDialog} className="btn-quiet">Cancel</button>
            <button disabled={pending || typed.trim().toLowerCase() !== "delete"} className="btn-quiet text-bear disabled:opacity-40">{pending ? "Deleting…" : "Delete for good"}</button>
          </div>
        </form>
    </Dialog>
  );
}
