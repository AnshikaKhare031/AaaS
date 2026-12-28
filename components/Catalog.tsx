"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { AAAS_CATEGORIES, matchesCategory } from "@/lib/constants/categories";
import type { Product } from "@/types/product";
import ProductGrid from "./ProductGrid";

export default function Catalog({ products, showCategories = false }: { products: Product[]; showCategories?: boolean }) {
  const params = useSearchParams();
  const input = useRef<HTMLInputElement>(null);
  const query = params.get("q") ?? "";
  const category = showCategories ? params.get("category") ?? "" : "";
  const sort = params.get("sort") ?? "";

  useEffect(() => {
    if (params.has("search")) input.current?.focus();
  }, [params]);

  function update(values: Record<string, string>) {
    const url = new URL(window.location.href);
    url.searchParams.delete("search");
    for (const [name, value] of Object.entries(values)) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    window.history.replaceState(null, "", url);
  }

  if (!products.length) return <ProductGrid products={products}/>;

  const terms = query.toLowerCase().trim().split(/\s+/);
  const results = products.filter(product => {
    if (category && !matchesCategory(product.category, category)) return false;
    const text = [product.name, product.category, product.description].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  if (sort === "asc") results.sort((a,b) => a.price - b.price);
  if (sort === "desc") results.sort((a,b) => b.price - a.price);

  const control = "rounded-xl border border-border bg-cream px-3 h-12 min-w-0 text-sm text-burgundy";
  return (
    <>
      <div className="flex gap-3 flex-wrap">
        <label className={`${control} flex gap-3 items-center basis-full sm:basis-52 grow`}>
          <Search size={18}/>
          <input ref={input} type="search" placeholder="Search pieces" aria-label="Search pieces" className="w-full h-full min-w-0"
            value={query} onChange={event => update({ q: event.target.value })}/>
        </label>
        {showCategories && (
          <select aria-label="Category" className={`${control} flex-1 sm:flex-none`} value={category}
            onChange={event => update({ category: event.target.value })}>
            <option value="">All categories</option>
            {AAAS_CATEGORIES.map(cat => <option key={cat.slug} value={cat.slug}>{cat.name}</option>)}
          </select>
        )}
        <select aria-label="Sort products" className={`${control} flex-1 sm:flex-none`} value={sort}
          onChange={event => update({ sort: event.target.value })}>
          <option value="">Newest first</option>
          <option value="asc">Price low to high</option>
          <option value="desc">Price high to low</option>
        </select>
      </div>
      <div className="my-5 flex gap-5 text-sm text-wine">
        <span role="status">{results.length} {results.length === 1 ? "piece" : "pieces"}</span>
        {(query || category || sort) && <button type="button" className="cursor-pointer underline underline-offset-4" onClick={() => {
          update({ q: "", category: "", sort: "" }); input.current?.focus();
        }}>Reset filters</button>}
      </div>
      {results.length ? <ProductGrid products={results}/> :
        <p className="py-16 font-serif text-3xl text-center text-burgundy">No matches. Try a different name or category.</p>}
    </>
  );
}
