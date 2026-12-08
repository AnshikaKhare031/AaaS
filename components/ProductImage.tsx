"use client";

import React, { useState } from "react";
import Image from "next/image";

interface ProductImageProps {
  src: string;
  alt: string;
}

export default function ProductImage({ src, alt }: ProductImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div className="relative aspect-square w-full max-w-[460px] max-h-[460px] lg:max-w-[580px] lg:max-h-[580px] mx-auto rounded-3xl overflow-hidden border border-[#D9C4B0] shadow-[0_12px_36px_rgba(84,27,27,0.06)] bg-[#FFF9F2] group">
      <Image
        src={src}
        alt={alt}
        fill
        priority
        onLoad={() => setIsLoaded(true)}
        className={`object-cover object-center transition-all duration-700 group-hover:scale-102 ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
        sizes="(max-width: 1024px) 100vw, 50vw"
      />
      <div className="absolute inset-0 bg-radial from-transparent to-[#541B1B]/5 pointer-events-none" />
    </div>
  );
}
