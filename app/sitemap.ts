import { MetadataRoute } from "next";
import { getActiveProductsServer } from "@/lib/supabase/products-server";
import { siteConfig } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url;

  // 1. Core static marketing and category pages
  const staticUrls: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      changeFrequency: "daily",
      priority: 1.0,
    },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.5 },
    {
      url: `${baseUrl}/products`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/category/handbags`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/category/keychains`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/category/accessories`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/refund-policy`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/shipping-policy`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms-and-conditions`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  // 2. Fetch active catalog products from Supabase to register dynamic product detail pages
  try {
    const products = await getActiveProductsServer();
    
    const productUrls: MetadataRoute.Sitemap = products
      .filter((p) => p.is_active !== false)
      .map((product) => {
        const dateString = product.updated_at || product.created_at || null;
        return {
          url: `${baseUrl}/product/${product.id}`,
          lastModified: dateString && Number.isFinite(Date.parse(dateString)) ? new Date(dateString) : undefined,
          changeFrequency: "weekly",
          priority: 0.7,
        };
      });

    return [...staticUrls, ...productUrls];
  } catch (error) {
    console.error("Failed to generate dynamic products sitemap mapping:", error);
    return staticUrls;
  }
}
