import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";

export const metadata: Metadata = { title: "Page not found | OrderBlocks" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <Link href="/" className="inline-block"><Logo /></Link>
        <h1 className="mt-8 font-display text-6xl font-extrabold">404</h1>
        <p className="mt-3 text-lg text-muted">This page does not exist.</p>
        <Link href="/" className="btn mt-8">Go to the home page</Link>
      </div>
    </main>
  );
}
