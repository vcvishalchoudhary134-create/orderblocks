// The OrderBlocks mark: two price zones (an order block above a demand zone) and a candle breaking out above them.
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="1" y="16" width="15" height="5" rx="1.5" className="fill-bull" />
      <rect x="4" y="9" width="12" height="5" rx="1.5" className="fill-accent" />
      <path d="M20.5 2v18" className="stroke-accent" strokeWidth="2" strokeLinecap="round" />
      <rect x="18" y="4" width="5" height="10" rx="1.2" className="fill-accent" />
    </svg>
  );
}
