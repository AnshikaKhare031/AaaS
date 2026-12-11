import type { Metadata } from "next";
import { getCanonicalUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Track Your Order | AaaS Atelier",
  description: "Track the shipping status of your handcrafted orders from AaaS Atelier securely after signing in with your order number and email address.",
  alternates: {
    canonical: getCanonicalUrl("/track-order"),
  },
  openGraph: {
    title: "Track Your Order | AaaS Atelier",
    description: "Track the shipping status of your handcrafted orders from AaaS Atelier securely after signing in with your order number and email address.",
  },
};

export default function TrackOrderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
