"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

// The cookie banner and its settings panel. The choice is kept in the "ob_consent" cookie for 180 days and
// passed to Google Consent Mode, so analytics or ads added later start only with permission.
// Footer "Cookie settings" reopens it (openCookieSettings).

type Choice = { analytics: boolean; ads: boolean; adUserData: boolean; adPersonalization: boolean; personalization: boolean };
const NAME = "ob_consent";
const EVENT = "ob-consent";
const OPEN = "ob-consent-open";

const read = (): string => document.cookie.split("; ").find((c) => c.startsWith(`${NAME}=`))?.slice(NAME.length + 1) ?? "";
const parse = (raw: string): Choice | null => {
  try {
    return raw ? (JSON.parse(decodeURIComponent(raw)) as Choice) : null;
  } catch {
    return null;
  }
};

type Gtag = (...args: unknown[]) => void;
function tellGoogle(c: Choice) {
  const w = window as unknown as { dataLayer?: unknown[]; gtag?: Gtag };
  w.dataLayer ??= [];
  w.gtag ??= function gtag() {
    // eslint-disable-next-line prefer-rest-params -- gtag reads the arguments object itself
    w.dataLayer!.push(arguments);
  };
  const v = (on: boolean) => (on ? "granted" : "denied");
  w.gtag("consent", "update", {
    analytics_storage: v(c.analytics),
    ad_storage: v(c.ads),
    ad_user_data: v(c.ads && c.adUserData),
    ad_personalization: v(c.ads && c.adPersonalization),
    personalization_storage: v(c.personalization),
  });
}

function save(c: Choice) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${NAME}=${encodeURIComponent(JSON.stringify(c))}; Max-Age=${180 * 86400}; Path=/; SameSite=Lax${secure}`;
  tellGoogle(c);
  dispatchEvent(new Event(EVENT));
}

// How many times settings were asked for (footer link); the panel shows when this is newer than its last close.
let opens = 0;
export const openCookieSettings = () => {
  opens++;
  dispatchEvent(new Event(OPEN));
};

const subscribe = (notify: () => void) => {
  addEventListener(EVENT, notify);
  return () => removeEventListener(EVENT, notify);
};
const subscribeOpen = (notify: () => void) => {
  addEventListener(OPEN, notify);
  return () => removeEventListener(OPEN, notify);
};

const ALL: Choice = { analytics: true, ads: true, adUserData: true, adPersonalization: true, personalization: true };
const NONE: Choice = { analytics: false, ads: false, adUserData: false, adPersonalization: false, personalization: false };

export default function CookieConsent() {
  // "server" until the browser has read the cookie, so nothing flashes before that.
  const raw = useSyncExternalStore(subscribe, read, () => "server");
  const opened = useSyncExternalStore(subscribeOpen, () => opens, () => 0);
  const [closedAt, setClosedAt] = useState(0);
  const [settings, setSettings] = useState(false);
  const [draft, setDraft] = useState<Choice | null>(null);

  const saved = raw === "server" ? null : parse(raw);
  const reopened = opened > closedAt;
  // A choice made on an earlier visit is passed to Google again on every page load.
  useEffect(() => {
    const c = raw === "server" ? null : parse(raw);
    if (c) tellGoogle(c);
  }, [raw]);
  if (raw === "server" || (saved && !reopened)) return null;

  const choice = draft ?? saved ?? NONE;
  const done = (c: Choice) => {
    save(c);
    setClosedAt(opens);
    setSettings(false);
    setDraft(null);
  };
  const showSettings = settings || reopened;

  return (
    <>
    <div aria-hidden className="fixed inset-0 z-[59] bg-black/40 backdrop-blur-sm" />
    <div role="dialog" aria-modal="true" aria-label="Cookie choices" aria-live="polite" className="fixed bottom-4 left-4 right-4 z-[60] sm:right-auto sm:w-[400px]">
      <div className="max-h-[85dvh] overflow-y-auto rounded-2xl border border-black/5 bg-white p-5 text-[#1f2328] shadow-[0_8px_24px_-8px_rgba(0,0,0,.25)]">
        {showSettings ? (
          <>
            <p className="text-sm text-[#4b5563]">
              Change your cookie preferences for each category of cookies. To find out more, read our{" "}
              <Link href="/cookie-policy" className="underline underline-offset-2">Cookie policy</Link>.
            </p>
            <div className="mt-4 space-y-3">
              <Category title="Essential cookies" text="Required for the website to work, such as keeping you signed in." always />
              <Category title="Analytics cookies" text="Help us understand usage and improve the site." on={choice.analytics} onChange={(analytics) => setDraft({ ...choice, analytics })} />
              <Category title="Advertising cookies" text="Help us and our trusted partners serve relevant ads and measure them." on={choice.ads} onChange={(ads) => setDraft({ ...choice, ads })} />
              <div className="rounded-xl border border-black/10 p-4">
                <p className="font-semibold">Google Consent Mode</p>
                <Toggle name="ad_user_data" text="Allow data for ads features (signals)." on={choice.ads && choice.adUserData} disabled={!choice.ads} onChange={(adUserData) => setDraft({ ...choice, adUserData })} />
                <Toggle name="ad_personalization" text="Allow personalized ads." on={choice.ads && choice.adPersonalization} disabled={!choice.ads} onChange={(adPersonalization) => setDraft({ ...choice, adPersonalization })} />
                <Toggle name="personalization_storage" text="Allow personalization storage." on={choice.personalization} onChange={(personalization) => setDraft({ ...choice, personalization })} />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <Button onClick={() => done(ALL)}>Accept all</Button>
              <Button onClick={() => done(NONE)}>Reject all</Button>
              <Button primary onClick={() => done(choice)}>Save choices</Button>
              {!reopened && <button type="button" onClick={() => setSettings(false)} className="cursor-pointer px-3 py-2 text-sm font-semibold">Back</button>}
            </div>
          </>
        ) : (
          <>
            <p className="text-lg font-bold">We care about your privacy</p>
            <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
              This website uses cookies needed for the site to work properly and, with your permission, cookies for usage insights.
              By accepting, you agree to store optional cookies on your device as described in our{" "}
              <Link href="/cookie-policy" className="underline underline-offset-2">Cookie policy</Link>.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button onClick={() => done(ALL)}>Accept all</Button>
              <Button onClick={() => done(NONE)}>Reject all</Button>
              <button type="button" onClick={() => setSettings(true)} className="cursor-pointer px-3 py-2 text-sm font-semibold">Cookie settings</button>
            </div>
          </>
        )}
      </div>
    </div>
    </>
  );
}

function Button({ children, onClick, primary }: { children: React.ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button
      type="button" onClick={onClick}
      className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition ${primary ? "border-[#10161a] bg-[#10161a] text-white hover:bg-black" : "border-black/15 bg-white hover:bg-black/5"}`}
    >
      {children}
    </button>
  );
}

function Category({ title, text, always, on, onChange }: { title: string; text: string; always?: boolean; on?: boolean; onChange?: (on: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-black/10 p-4">
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="mt-1 block text-sm text-[#4b5563]">{text}</span>
      </span>
      {always ? (
        <span className="shrink-0 text-sm font-semibold">Always on</span>
      ) : (
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={!!on} onChange={(e) => onChange?.(e.target.checked)} className="size-4 accent-[#10161a]" />
          On
        </label>
      )}
    </div>
  );
}

function Toggle({ name, text, on, disabled, onChange }: { name: string; text: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className={`mt-3 flex items-start justify-between gap-4 ${disabled ? "opacity-50" : "cursor-pointer"}`}>
      <span>
        <span className="block font-mono text-sm font-semibold">{name}</span>
        <span className="block text-sm text-[#4b5563]">{text}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[#10161a]" />
        On
      </span>
    </label>
  );
}
