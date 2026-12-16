import { stopViewing } from "@/app/actions";
import { viewedUser } from "@/lib/auth";

// Shown on every app page while an admin has a user's account open, so nobody mistakes it for their own.
export default async function ViewingAs() {
  const user = await viewedUser();
  if (!user) return null;
  return (
    <form action={stopViewing} className="fixed bottom-20 left-1/2 z-50 flex max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-full bg-amber-300 py-1.5 pl-4 pr-1.5 text-sm text-[#1a1400] shadow-2xl md:bottom-5">
      <span className="truncate">Admin: you are in <b>{user.name}</b>&apos;s account</span>
      <button className="shrink-0 cursor-pointer rounded-full bg-black px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/80">Exit</button>
    </form>
  );
}
