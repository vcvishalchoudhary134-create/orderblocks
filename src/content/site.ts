import { INSTRUMENTS, NON_FNO } from "@/lib/universe";

// Business details come from .env. Until they are filled in, pages show the [brackets].
export const SITE = {
  name: "OrderBlocks",
  business: process.env.BUSINESS_NAME || "[business name]",
  city: process.env.BUSINESS_CITY || "[city, state]",
  email: process.env.CONTACT_EMAIL || "[contact email]",
  grievanceOfficer: process.env.GRIEVANCE_OFFICER || "[grievance officer name]",
  phone: process.env.CONTACT_PHONE || "+91 98055 59015",
  legalUpdated: "1 January 2027",
  cookiesUpdated: "3 December 2026",
  refundDays: 7,
  refundPolicyUpdated: "1 January 2027",
};

// The public address, used in search-engine files and link previews. Set SITE_URL in .env.
export const siteUrl = (process.env.SITE_URL || "http://localhost:3210").replace(/\/$/, "");

// F&O stocks only: the Non-F&O extras are scanned but not counted.
export const STOCK_COUNT = INSTRUMENTS.filter((i) => !i.index && i.sector !== NON_FNO).length;

// Social pages from .env. A logo shows in the footer only once its link is filled in.
export const SOCIAL = {
  youtube: process.env.SOCIAL_YOUTUBE || "",
  instagram: process.env.SOCIAL_INSTAGRAM || "",
  telegram: process.env.SOCIAL_TELEGRAM || "",
  x: process.env.SOCIAL_X || "",
  linkedin: process.env.SOCIAL_LINKEDIN || "",
};

// The <title> of a page: with our name when both fit in what Google shows (about 60 characters), else without.
export const pageTitle = (title: string) => (title.length + SITE.name.length + 3 <= 60 ? `${title} | ${SITE.name}` : title);

// A section's id, from its heading in any language.
export const anchor = (heading: string) => heading.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

export type Section = [heading: string, ...paragraphs: string[]];

// A page that sets its own openGraph loses the layout's, including the share image, so each one starts from this.
export const SHARE = {
  siteName: "OrderBlocks",
  type: "website" as const,
  images: [{ url: "/opengraph-image.png", width: 1600, height: 900 }],
};
