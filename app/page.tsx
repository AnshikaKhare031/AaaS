import Link from "next/link";
import { Flower } from "lucide-react";
import Hero from "@/components/Hero";
import AboutSection from "@/components/AboutSection";
import CategoryCard from "@/components/CategoryCard";
import ProductCard from "@/components/ProductCard";
import CatalogUnavailable from "@/components/CatalogUnavailable";
import { getActiveProductsServer } from "@/lib/supabase/products-server";
import { AAAS_CATEGORIES } from "@/lib/constants/categories";

export const metadata = { alternates: { canonical: "/" } };

export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await getActiveProductsServer().catch(() => null);
  const slides = (products ?? [])
    .filter(product => product.image_url.trim())
    .map(({ id, name, image_url }) => ({ id, name, image_url }));

  return (
    <div className="bg-[#fffaf4] text-burgundy pt-[105px] md:pt-[113px]">
      <Hero initialProducts={slides} />
      <section id="categories" className="scroll-mt-24 py-12 md:py-16 mx-auto w-[88%] max-w-[1300px]">
        <h2 className="flex justify-center items-center gap-3 font-serif text-[clamp(1.58rem,7.3vw,2.85rem)] tracking-[-.022em] font-[425] mb-9">
          <Flower size={20} strokeWidth={1.4} className="text-[#ac6956]"/>Shop by category<Flower size={20} strokeWidth={1.4} className="text-[#ac6956]"/>
        </h2>
        <div className="grid sm:grid-cols-3 gap-7 sm:gap-5 lg:gap-8">
          {AAAS_CATEGORIES.map(category => <CategoryCard key={category.slug} category={category}/>)}
        </div>
      </section>
      <section className="mx-auto w-[88%] max-w-[1300px] border-t border-border py-12 md:py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-serif text-[clamp(1.58rem,7.3vw,2.85rem)] tracking-[-.022em] font-[425]">New arrivals</h2>
          <Link href="/products" className="text-sm font-semibold underline underline-offset-4">View all</Link>
        </div>
        {!products ? <CatalogUnavailable/> : !products.length ? <p>Check back soon for new pieces.</p> : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-7">
            {products.slice(0,4).map(product => <ProductCard key={product.id} product={product}/>)}
          </div>
        )}
      </section>
      <AboutSection/>
    </div>
  );
}
