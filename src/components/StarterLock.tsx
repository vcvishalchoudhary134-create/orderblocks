import Link from "next/link";

// Starter: a Pro page shown blurred behind a lock, so the user sees what Pro adds. Nothing behind it can be used.
export default function StarterLock({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <div aria-hidden inert className="pointer-events-none max-h-[85vh] select-none overflow-hidden blur-[3px] opacity-60">
        {children}
      </div>
      <div className="absolute inset-0 grid place-items-start justify-center pt-24">
        <div className="max-w-sm rounded-2xl border border-white/15 bg-[#0f1115]/95 p-6 text-center shadow-2xl">
          <p className="text-3xl" aria-hidden>🔒</p>
          <h2 className="mt-2 font-display text-lg font-bold">{title}</h2>
          <p className="mt-2 text-sm text-muted">{text}</p>
          <Link href="/checkout?plan=monthly" className="btn mt-4 inline-block px-5 py-2 text-sm">Upgrade to Pro →</Link>
        </div>
      </div>
    </div>
  );
}
