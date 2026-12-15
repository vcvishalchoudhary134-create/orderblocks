import { SHARE } from "@/content/site";
import type { Metadata } from "next";
import FeaturePage from "@/components/FeaturePage";
import { featureBySlug } from "@/content/features";

const feature = featureBySlug("market-map");

export const metadata: Metadata = {
  title: feature.seoTitle,
  description: feature.description,
  alternates: { canonical: "/market-map" },
  openGraph: { ...SHARE, title: feature.seoTitle, description: feature.description, url: "/market-map" },
};

export default function Page() {
  return <FeaturePage feature={feature} />;
}
