"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { Product } from "@/types/product";

interface HeroProps {
  initialProducts: Pick<Product, "id" | "image_url" | "name">[];
}

export default function Hero({ initialProducts }: HeroProps) {
  const [failed, setFailed] = useState<string[]>([]);
  const products = initialProducts.filter(p => !failed.includes(p.image_url));
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const reducedMotion = useReducedMotion();
  const count = products.length;
  const index = count ? activeIndex % count : 0;
  const activeProduct = products[index];

  function move(offset: number) {
    if (count > 1) setActiveIndex(i => (i + offset + count) % count);
  }

  useEffect(() => {
    if (isHovered || isFocused || reducedMotion || count < 2) return;
    const interval = setInterval(() => {
      if (!document.hidden) setActiveIndex(i => (i + 1) % count);
    }, 6000);
    return () => clearInterval(interval);
  }, [isHovered, isFocused, reducedMotion, count, activeIndex]);

  return (
    <section className="grid md:grid-cols-2 bg-[#fbf2e7] text-burgundy">
      <div className="relative isolate flex flex-col justify-center items-center md:items-start text-center md:text-left px-5 md:pl-[max(6vw,calc(50vw-650px))] md:pr-4 py-10 md:py-20 md:min-h-[clamp(510px,42vw,700px)]">
        <svg aria-hidden="true" viewBox="0 0 700 132" className="absolute bottom-0 left-0 w-full -z-10 text-[#bc725c]/50" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M-5 80C79 10 140 171 286 101S488 126 561 80C594 60 591 26 571 32C560 35 556 46 556 51C549 35 525 38 527 55C530 82 627 109 706 23"/>
        </svg>
        <h1 className="font-serif text-[clamp(2.4rem,11.6vw,4.5rem)] md:text-[clamp(2.75rem,6.1vw,6.25rem)] font-[420] tracking-[-.02em] [word-spacing:.045em] leading-[1.06]">
          Soft things for<br/><em className="text-[#973f42]">everyday joy.</em>
        </h1>
        <p className="max-w-[26em] text-[15px] lg:text-[17px] leading-[1.62] text-[#644842] mt-5 text-pretty">
          Discover crochet bags, keychains and accessories made by hand, one stitch at a time.
        </p>
        <div className="flex items-center gap-6 lg:gap-9 mt-7 mb-4 md:mb-8 text-sm font-semibold">
          <Link href="/products" className="inline-flex items-center gap-3 rounded-full bg-[#712531] text-cream px-5 lg:px-7 py-4 hover:bg-burgundy transition-colors">
            Shop collection <ArrowRight size={18}/>
          </Link>
          <a href="#about" className="border-b pb-1 hover:text-wine">Our story</a>
        </div>
      </div>
      <div className="flex items-center justify-center px-6 pb-10 md:py-9 md:pr-[6vw]">
        <div
          role="region"
          aria-label="Featured products"
          aria-roledescription="carousel"
          onPointerEnter={event => { if (event.pointerType === "mouse") setIsHovered(true); }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={event => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }}
          onTouchStart={event => {
            const touch = event.touches[0];
            touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
          }}
          onTouchEnd={event => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start) return;
            const end = event.changedTouches[0];
            const dx = end.clientX - start.x;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.y)) {
              move(dx < 0 ? 1 : -1);
            }
          }}
          onPointerLeave={() => setIsHovered(false)}
          className="relative isolate w-full max-w-[420px] sm:max-w-[460px]"
        >
            {/* Blush Beige soft decorative glow */}
            <div className="absolute -inset-2 rounded-t-[230px] rounded-b-3xl bg-[#EBCDB8]/50 -z-10 blur-xs" />

            {/* Arched Picture Window */}
            <div className="relative rounded-t-[220px] rounded-b-2xl border-2 border-[#D9C4B0] bg-[#FFF9F2] p-3.5 sm:p-5 shadow-[0_20px_50px_rgba(84,27,27,0.08)]">
              {/* Inner Arched Image Area */}
              <div className="relative aspect-[4/5] w-full rounded-t-[200px] rounded-b-xl overflow-hidden bg-[#F8EEE2] flex items-center justify-center">
                {activeProduct ? (
                  <Link href={`/product/${activeProduct.id}`} prefetch={false}
                    aria-label={`View ${activeProduct.name}, ${index + 1} of ${count}`}
                    aria-keyshortcuts="ArrowLeft ArrowRight"
                    className="relative block w-full h-full rounded-t-[200px] rounded-b-xl focus-visible:outline-offset-[-4px]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeProduct.id}
                        initial={{ opacity: 0, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: reducedMotion ? 0 : 0.65, ease: "easeInOut" }}
                        className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-t-[200px] rounded-b-xl"
                      >
                        <Image
                          src={activeProduct.image_url}
                          alt={activeProduct.name || "Handcrafted Product"}
                          fill
                          className="w-full h-full object-cover object-center transition-all duration-500"
                          priority={index === 0}
                          onError={() => setFailed(urls => [...urls, activeProduct.image_url])}
                          sizes="(max-width: 768px) 90vw, 45vw"
                        />
                      </motion.div>
                    </AnimatePresence>
                  </Link>
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 text-center space-y-3 select-none">
                    <div className="w-14 h-14 rounded-full bg-[#EBCDB8]/50 text-[#541B1B] flex items-center justify-center">
                      <Sparkles size={24} className="text-[#B58A58]" />
                    </div>
                    <p className="font-serif text-xl sm:text-2xl text-[#541B1B] font-medium">
                      Handmade crochet
                    </p>
                    <p className="text-xs text-[#8B454B] font-sans font-light max-w-xs leading-relaxed">
                      New handmade pieces are coming soon.
                    </p>
                  </div>
                )}

              </div>
            </div>
        </div>
      </div>
    </section>
  );
}
