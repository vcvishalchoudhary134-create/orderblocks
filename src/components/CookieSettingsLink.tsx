"use client";

import { openCookieSettings } from "./CookieConsent";

// "Cookie settings" in the footer: reopens the cookie choices.
export default function CookieSettingsLink({ className }: { className?: string }) {
  return <button type="button" onClick={openCookieSettings} className={`cursor-pointer text-left ${className ?? ""}`}>Cookie settings</button>;
}
