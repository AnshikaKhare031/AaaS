import React, { Suspense } from "react";
import { getActiveProductsServer } from "@/lib/supabase/products-server";
import CatalogUnavailable from "@/components/CatalogUnavailable";
import Catalog from "@/components/Catalog";
import { ProductCardSkeleton } from "@/components/Skeletons";
import { getCanonicalUrl, siteConfig } from "@/lib/seo";
import { generateBreadcrumbSchema, serializeJsonLd } from "@/lib/schema";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All Products | Handmade Items",
  description: "Shop handmade crochet bags, keychains and accessories from AasCreation.",
  alternates: {
    canonical: getCanonicalUrl("/products"),
  },
  openGraph: {
    type: "website",
    url: getCanonicalUrl("/products"),
    title: "All Products | AasCreation",
    description: "Shop handmade crochet bags, keychains and accessories from AasCreation.",
  },
};

export default function ProductsPage() {
  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: "Home", item: siteConfig.url },
    { name: "All Products", item: `${siteConfig.url}/products` },
  ]);

  return (
    <section className="pt-28 pb-16 md:pt-36 md:pb-28 min-h-screen bg-[#fffaf4]">
      {/* Breadcrumb JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbsSchema) }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Header */}
        <div className="max-w-2xl mb-7 space-y-3 font-sans">
          <h1 className="font-serif text-3xl sm:text-5xl md:text-6xl tracking-tight text-[#541B1B] font-light">
            Shop all
          </h1>
          <p className="text-[#3B241C] font-light leading-relaxed text-sm sm:text-base opacity-85">
            Browse handmade bags, keychains and accessories.
          </p>
        </div>

        {/* Product Grid */}
        <Suspense
          fallback={
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          }
        >
          <ProductsContent />
        </Suspense>
      </div>
    </section>
  );
}

async function ProductsContent() {
  const products = await getActiveProductsServer().catch(() => null);
  return products ? <Catalog products={products} showCategories /> : <CatalogUnavailable />;
}
