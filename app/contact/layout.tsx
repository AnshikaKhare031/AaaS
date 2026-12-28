import type { Metadata } from "next";
import { getCanonicalUrl } from "@/lib/seo";

const title = "Contact AasCreation";
const description = "Ask about a crochet piece, an order or a custom request.";
const url = getCanonicalUrl("/contact");
export const metadata: Metadata = {
  title: { absolute: title }, description,
  alternates: { canonical: url },
  openGraph: { title, description, url },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
