import type { Metadata } from "next";
import FeaturePage from "@/components/FeaturePage";
import { featureBySlug } from "@/content/features";

const feature = featureBySlug("order-block-charts");

export const metadata: Metadata = {
  title: feature.seoTitle,
  description: feature.description,
  alternates: { canonical: "/order-block-charts" },
  openGraph: { title: feature.seoTitle, description: feature.description, url: "/order-block-charts" },
};

export default function Page() {
  return <FeaturePage feature={feature} />;
}
