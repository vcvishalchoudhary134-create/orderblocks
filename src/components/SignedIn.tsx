"use client";

import { useSyncExternalStore } from "react";

// Whether this browser holds a Supabase sign-in, read from its cookie. The public pages are cached and the same for
// everyone, so the server cannot say. Only picks which buttons to show: every app page still checks the user itself.
const never = () => () => {};
const hasSession = () => /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=[^;]/.test(document.cookie);
export const useSignedIn = () => useSyncExternalStore(never, hasSession, () => false);

export default function SignedIn({ children, otherwise }: { children: React.ReactNode; otherwise: React.ReactNode }) {
  return useSignedIn() ? children : otherwise;
}
