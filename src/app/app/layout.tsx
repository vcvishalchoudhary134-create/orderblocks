import type { Metadata } from "next";
import ViewingAs from "@/components/ViewingAs";

// The app is behind sign-in; robots.txt blocks it, and this keeps a linked URL out of the index too.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<ViewingAs /></>;
}
