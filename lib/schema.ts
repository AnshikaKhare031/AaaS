import { offerAvailability } from "./inventory";
import { Product } from "@/types/product";
import { siteConfig, getCanonicalUrl } from "./seo";
import { contactConfig } from "./contact";

/**
 * Generates schema.org Product structured data markup.
 */
export function generateProductSchema(product: Product) {
  const productName = product.name || product.title || "Handcrafted Piece";
  const cleanDescription = product.description || `Buy ${productName} from ${siteConfig.brandName}. Handmade crochet from India.`;
  
  return {
    "@context": "https://schema.org" as const,
    "@type": "Product" as const,
    "name": productName,
    "image": product.image_url,
    "description": cleanDescription,
    "brand": {
      "@type": "Brand" as const,
      "name": siteConfig.brandName,
    },
    "offers": {
      "@type": "Offer" as const,
      "url": `${siteConfig.url}/product/${product.id}`,
      "priceCurrency": "INR",
      "price": product.price,
      "availability": offerAvailability(product.id),
      "itemCondition": "https://schema.org/NewCondition" as const,
    },
    "category": product.category,
  };
}

/**
 * Generates schema.org Organization structured data markup.
 */
export function generateOrganizationSchema() {
  const socialLinks = [
    contactConfig.instagramUrl,
  ].filter(Boolean);

  return {
    "@context": "https://schema.org" as const,
    "@type": "Organization" as const,
    "name": siteConfig.brandName,
    "url": siteConfig.url,
    "logo": getCanonicalUrl("/images/aascreation-logo.png"),
    "sameAs": socialLinks,
    "contactPoint": {
      "@type": "ContactPoint" as const,
      "telephone": contactConfig.whatsAppDisplay,
      "contactType": "customer support",
      "email": contactConfig.supportEmail || undefined,
    }
  };
}

/**
 * Generates schema.org WebSite structured data markup.
 */
export function generateWebsiteSchema() {
  return {
    "@context": "https://schema.org" as const,
    "@type": "WebSite" as const,
    "name": siteConfig.name,
    "url": siteConfig.url,
  };
}

/**
 * Serializes structured data JSON-LD safely for inline script tags by escaping '<'.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * Generates schema.org BreadcrumbList structured data markup.
 */
export function generateBreadcrumbSchema(items: { name: string; item: string }[]) {
  return {
    "@context": "https://schema.org" as const,
    "@type": "BreadcrumbList" as const,
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem" as const,
      "position": index + 1,
      "name": item.name,
      "item": item.item,
    })),
  };
}
