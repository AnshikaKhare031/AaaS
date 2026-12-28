"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Product } from "@/types/product";
import { ArrowUpRight, ImageOff } from "lucide-react";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const [failed, setFailed] = useState(false);
  const productName = product.name || product.title || "Handmade Item";
  const productHref = `/product/${product.id}`;

  return (
    <Link
      href={productHref}
      className="group block focus:outline-none focus-visible:ring-1 focus-visible:ring-[#541B1B] rounded-2xl"
    >
      <div className="flex flex-col bg-[#FFF9F2] rounded-2xl border border-[#D9C4B0] overflow-hidden shadow-none hover:border-[#722F37] hover:shadow-[0_8px_24px_rgba(84,27,27,0.06)] transition-all duration-300 cursor-pointer h-full"
      >
        {/* Product Image Frame */}
        <div className="relative aspect-square w-full overflow-hidden bg-[#F8EEE2]">
          {failed || !product.image_url ? (
            <span className="absolute inset-0 grid place-items-center text-wine" aria-label="Image unavailable"><ImageOff/></span>
          ) : <Image
            src={product.image_url}
            alt={productName}
            fill
            onError={() => setFailed(true)}
            className="object-cover transition-transform duration-700 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw"
          />}

          {/* Subtle Hover Indicator */}
          <div className="absolute top-2.5 right-2.5 md:top-3 md:right-3 w-7 h-7 rounded-full bg-[#FFF9F2]/90 border border-[#D9C4B0] text-[#541B1B] hidden md:flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-2xs">
            <ArrowUpRight size={13} className="text-[#541B1B]" />
          </div>
        </div>

        {/* Product Meta Details */}
        <div className="p-3.5 sm:p-5 flex flex-col flex-grow justify-between space-y-3 font-sans">
          <div className="space-y-1.5">
            {/* Category */}
            <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#8B454B]">
              <span className="font-medium truncate">
                {product.category || "Handmade"}
              </span>
            </div>

            {/* Product Title */}
            <h3 className="font-serif text-base sm:text-xl leading-[1.28] tracking-[-.015em] text-[#541B1B] transition-colors duration-200 line-clamp-2 font-[450]">
              {productName}
            </h3>
          </div>

          {/* Pricing & CTA */}
          <div className="pt-2 border-t border-[#D9C4B0]/50 flex items-center justify-between">
            <span className="font-sans text-[15px] sm:text-base tabular-nums font-semibold text-[#541B1B]">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            <span className="text-[10px] uppercase tracking-[0.09em] font-semibold text-[#8B454B] group-hover:text-[#541B1B] transition-colors duration-200">
              Details &rarr;
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
