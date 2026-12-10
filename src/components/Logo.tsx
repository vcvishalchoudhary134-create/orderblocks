import { LogoMark } from "./LogoMark";

// The word mark in two colours: "Order" in the text colour, "Blocks" in the accent.
export default function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-lg font-bold">
      <LogoMark />
      <span>Order<span className="text-accent">Blocks</span></span>
    </span>
  );
}
