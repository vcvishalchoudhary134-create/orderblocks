"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { deleteUser, editUser } from "@/app/actions";

type Person = { id: number; name: string; email: string; paid_until: number; plus_until: number; paid: boolean; admin: boolean };

// A time as the date it falls on in India, for a date field.
const dateOf = (ms: number) => (ms ? new Date(ms + 19_800_000).toISOString().slice(0, 10) : "");

const closeDialog = (e: React.MouseEvent<HTMLButtonElement>) => e.currentTarget.closest("dialog")?.close();

// Edit and Delete for one row of the users list. Each opens a dialog.
export default function UserActions({ user }: { user: Person }) {
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <button type="button" onClick={() => setOpen("edit")} aria-label={`Edit ${user.name}`} className="btn-quiet text-xs">Edit</button>
      {!user.admin && <button type="button" onClick={() => setOpen("delete")} aria-label={`Delete ${user.name}`} className="btn-quiet text-xs text-bear">Delete</button>}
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
  const [v, setV] = useState({ name: user.name, email: user.email, paid_until: dateOf(user.paid_until), plus_until: dateOf(user.plus_until) });
  const field = (name: keyof typeof v) => ({ name, value: v[name], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [name]: e.target.value }), className: "field mt-1 w-full" });
  return (
    <Dialog title="Edit user" done={!!result?.ok} onClose={onClose}>
      <form action={action} className="space-y-3">
          <input type="hidden" name="id" value={user.id} />
          <label className="block text-muted">Name<input {...field("name")} required maxLength={80} /></label>
          <label className="block text-muted">Email<input {...field("email")} type="email" required maxLength={200} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-muted">Pro until<input {...field("paid_until")} type="date" /></label>
            <label className="block text-muted">Pro + Telegram until<input {...field("plus_until")} type="date" /></label>
          </div>
          <p className="text-xs text-muted">They sign in with this email. Empty date: no plan.</p>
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
          {user.paid ? (
            <p className="text-amber-300">This user has real payments, so the account cannot be deleted: the payment records would go with it. Open the user and use Block instead.</p>
          ) : (
            <>
              <p className="text-muted">This removes their sign-in, plan, journal, watchlist, tickets and test payments. It cannot be undone.</p>
              <label className="block text-muted">Type <b className="text-ink">delete</b> to confirm
                <input name="confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="field mt-1 w-full" />
              </label>
            </>
          )}
          {result && !result.ok && <p role="alert" className="text-bear">{result.text}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={closeDialog} className="btn-quiet">{user.paid ? "Close" : "Cancel"}</button>
            {!user.paid && <button disabled={pending || typed.trim().toLowerCase() !== "delete"} className="btn-quiet text-bear disabled:opacity-40">{pending ? "Deleting…" : "Delete for good"}</button>}
          </div>
        </form>
    </Dialog>
  );
}
