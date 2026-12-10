import { SITE } from "@/content/site";
import { LogoMark } from "./LogoMark";

export default function Logo() {
  return <span className="flex items-center gap-2 font-display text-lg font-bold"><LogoMark />{SITE.name}</span>;
}
