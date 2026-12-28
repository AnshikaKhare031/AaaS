const domain = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const host = process.env.VERCEL_URL?.trim();
const fallbackUrl = host && /^[a-z0-9.-]+$/i.test(host) ? "https://" + host : "http://localhost:3000";
const siteUrl = domain ? new URL(domain).origin : fallbackUrl;
if (domain && (!/^https?:\/\//i.test(domain) || domain.replace(/\/$/, "") !== siteUrl)) {
  throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTP(S) origin without a path.");
}

export const siteConfig = {
  indexable: !!domain?.startsWith("https://") && process.env.VERCEL_ENV !== "preview",
  url: siteUrl,
  name: "AasCreation",
  brandName: "AasCreation",
  defaultTitle: "AasCreation | Handmade Crochet Bags, Keychains & Accessories",
  defaultDescription: "Shop crochet bags, floral keychains and hair accessories, all handmade in India.",
  defaultOgImage: siteUrl + "/images/aascreation-logo.png",
  twitterCard: "summary_large_image" as const,
  locale: "en_IN",
  keywords: [
    "handmade crochet",
    "crochet handbags",
    "crochet gifts",
    "amigurumi keychains",
    "crochet accessories",
    "luxury handcrafted gifts",
    "handmade in India",
    "AasCreation",
    "slow fashion crochet",
    "crochet shop"
  ],
  author: {
    name: "AasCreation Team",
    url: siteUrl
  }
};

/**
 * Helper to generate a standardized canonical URL for any route path.
 * Ensures consistent domain prefixes and eliminates trailing slash issues.
 */
export function getCanonicalUrl(path = "") {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  // Remove trailing slash if present (except for root homepage)
  const formattedPath = cleanPath === "/" ? "" : cleanPath.replace(/\/$/, "");
  return `${siteConfig.url}${formattedPath}`;
}
