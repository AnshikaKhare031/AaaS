import { MetadataRoute } from "next";
import { siteConfig } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  if (!siteConfig.indexable) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api",
        "/login",
        "/signup",
        "/forgot-password",
        "/reset-password",
        "/my-orders",
        "/auth/",
        "/profile",
        "/cart",
        "/checkout",
        "/order-confirmation",
      ],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
