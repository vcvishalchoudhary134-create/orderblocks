import Image from "next/image";

export function Check() {
  return (
    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-accent/15">
      <svg width="13" height="13" viewBox="0 0 18 18"><path d="M3 9.5l4 4 8-9" fill="none" className="stroke-accent" strokeWidth="2.8" /></svg>
    </span>
  );
}

export function Cross() {
  return (
    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-bear/15">
      <svg width="11" height="11" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" className="stroke-bear" strokeWidth="2.2" /></svg>
    </span>
  );
}

// An iPhone-style frame: metal edge, side buttons, Dynamic Island, status bar and home indicator.
export function Phone({ src, alt, className, preload, sizes, children }: { src: string; alt: string; className: string; preload?: boolean; sizes: string; children?: React.ReactNode }) {
  const side = "absolute w-[3px] bg-linear-to-b from-[#6b7074] to-[#3a3e41]";
  return (
    <div className={`relative ${className}`}>
      <span aria-hidden className={`${side} -left-[3px] top-[17%] h-7 rounded-l-sm`} />
      <span aria-hidden className={`${side} -left-[3px] top-[25%] h-12 rounded-l-sm`} />
      <span aria-hidden className={`${side} -left-[3px] top-[33%] h-12 rounded-l-sm`} />
      <span aria-hidden className={`${side} -right-[3px] top-[28%] h-20 rounded-r-sm`} />
      <div className="rounded-[54px] bg-linear-to-br from-[#8a8f93] via-[#3b3f42] to-[#6d7276] p-[3px] shadow-[0_40px_80px_-30px_black]">
        <div className="rounded-[51px] bg-black p-[10px]">
          <div className="relative overflow-hidden rounded-[42px] bg-page">
            <div aria-hidden className="flex items-center justify-between px-7 pb-1.5 pt-3.5 text-[12px] font-semibold text-white">
              <span>9:41</span>
              <span className="flex items-center gap-1.5">
                <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
                <svg width="15" height="11" viewBox="0 0 15 11" fill="currentColor"><path d="M7.5 2.2c2.1 0 4 .8 5.5 2.1l1.1-1.2A9.6 9.6 0 0 0 7.5.5 9.6 9.6 0 0 0 .9 3.1L2 4.3a8 8 0 0 1 5.5-2.1zm0 3.3c1.2 0 2.3.5 3.2 1.2l1.1-1.2A6.3 6.3 0 0 0 7.5 3.8c-1.6 0-3.1.6-4.3 1.7l1.1 1.2c.9-.7 2-1.2 3.2-1.2zm0 3.3c-.5 0-1 .2-1.3.5l1.3 1.4 1.3-1.4c-.3-.3-.8-.5-1.3-.5z" /></svg>
                <svg width="25" height="12" viewBox="0 0 25 12"><rect x="0.5" y="0.5" width="21" height="11" rx="3.5" fill="none" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor" /><path d="M23 4v4c.8-.3 1.3-1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity="0.4" /></svg>
              </span>
            </div>
            <span aria-hidden className="absolute left-1/2 top-2.5 z-10 h-[27px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
            <Image src={src} alt={alt} width={780} height={1640} preload={preload} sizes={sizes} className="aspect-[4/7] w-full object-cover object-top" />
            <div aria-hidden className="animate-scan pointer-events-none absolute inset-0">
              <div className="h-16 bg-linear-to-b from-transparent via-accent/25 to-transparent">
                <div className="relative top-1/2 h-px bg-accent/80" />
              </div>
            </div>
            {children}
            <span aria-hidden className="absolute bottom-2 left-1/2 z-10 h-[5px] w-[38%] -translate-x-1/2 rounded-full bg-white/80" />
          </div>
        </div>
      </div>
    </div>
  );
}

