import { SHARE } from "@/content/site";
import type { Metadata } from "next";
import FeaturePage from "@/components/FeaturePage";
import { featureBySlug } from "@/content/features";

const feature = featureBySlug("scanner");

export const metadata: Metadata = {
  title: feature.seoTitle,
  description: feature.description,
  alternates: { canonical: "/scanner" },
  openGraph: { ...SHARE, title: feature.seoTitle, description: feature.description, url: "/scanner" },
};

export default function Page() {
  return <FeaturePage feature={feature} />;
}
