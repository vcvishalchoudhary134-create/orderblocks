import { SHARE } from "@/content/site";
import type { Metadata } from "next";
import FeaturePage from "@/components/FeaturePage";
import { featureBySlug } from "@/content/features";

const feature = featureBySlug("strength-board");

export const metadata: Metadata = {
  title: feature.seoTitle,
  description: feature.description,
  alternates: { canonical: "/strength-board" },
  openGraph: { ...SHARE, title: feature.seoTitle, description: feature.description, url: "/strength-board" },
};

export default function Page() {
  return <FeaturePage feature={feature} />;
}
