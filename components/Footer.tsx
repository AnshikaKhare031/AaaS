"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Instagram, Mail, MessageCircle } from "lucide-react";
import { contactConfig, getWhatsAppLink } from "@/lib/contact";
import BrandLogo from "@/components/BrandLogo";

export default function Footer() {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer className="bg-[#3B1018] text-[#FFF9F2] border-t border-[#722F37]/50 pt-14 pb-10 md:pt-20 md:pb-14 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-8">
        
        {/* Brand Information */}
        <div className="md:col-span-2 flex flex-col space-y-4">
          <Link href="/" className="inline-block w-fit">
            <BrandLogo square />
          </Link>
          <p className="text-[#FFF9F2]/80 text-xs sm:text-sm max-w-sm leading-relaxed font-sans font-light">
            Handmade crochet handbags, keychains and accessories, crafted one stitch at a time in India.
          </p>
          <div className="pt-2 text-xs font-serif italic text-[#B58A58]">
            &ldquo;Thoughtfully crafted by hand, made to cherish.&rdquo;
          </div>
        </div>

        {/* Categories / Quick Links */}
        <div className="flex flex-col space-y-3.5">
          <h4 className="text-[11px] uppercase tracking-[0.24em] font-medium text-[#B58A58] font-sans">
            Collections
          </h4>
          <ul className="space-y-2.5 text-xs sm:text-sm text-[#FFF9F2]/85 font-sans font-light">
            <li>
              <Link href="/products" className="hover:text-[#D99B8A] transition-colors duration-200">
                All Products
              </Link>
            </li>
            <li>
              <Link href="/category/handbags" className="hover:text-[#D99B8A] transition-colors duration-200">
                Handbags
              </Link>
            </li>
            <li>
              <Link href="/category/keychains" className="hover:text-[#D99B8A] transition-colors duration-200">
                Keychains
              </Link>
            </li>
            <li>
              <Link href="/category/accessories" className="hover:text-[#D99B8A] transition-colors duration-200">
                Accessories
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact Links */}
        <div className="flex flex-col space-y-3.5">
          <h4 className="text-[11px] uppercase tracking-[0.24em] font-medium text-[#B58A58] font-sans">
            Connect
          </h4>
          <ul className="space-y-3 text-xs sm:text-sm text-[#FFF9F2]/85 font-sans font-light">
            <li>
              <a
                href={getWhatsAppLink("Hi AasCreation! I'd like to ask about your crochet collections.")}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat with AasCreation on WhatsApp"
                className="flex items-center space-x-2.5 hover:text-[#D99B8A] transition-colors duration-200 group"
              >
                <MessageCircle size={15} className="text-[#FFF9F2] group-hover:text-[#D99B8A] group-hover:scale-110 transition-transform" />
                <span>WhatsApp Direct</span>
              </a>
            </li>
            <li>
              <a
                href={contactConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow AasCreation on Instagram"
                className="flex items-center space-x-2.5 hover:text-[#D99B8A] transition-colors duration-200 group"
              >
                <Instagram size={15} className="text-[#FFF9F2] group-hover:text-[#D99B8A] group-hover:scale-110 transition-transform" />
                <span>{contactConfig.instagramHandle}</span>
              </a>
            </li>
            <li>
              <a
                href={contactConfig.isEmailConfigured ? `mailto:${contactConfig.supportEmail}` : "/contact"}
                aria-label="Email AasCreation"
                className="flex items-center space-x-2.5 hover:text-[#D99B8A] transition-colors duration-200 group"
              >
                <Mail size={15} className="shrink-0 text-[#FFF9F2] group-hover:text-[#D99B8A] group-hover:scale-110 transition-transform" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{contactConfig.supportEmail || "Contact us"}</span>
              </a>
            </li>
          </ul>
        </div>

      </div>

      {/* Bottom Sub-bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 mt-12 md:mt-16 pt-6 border-t border-[#722F37]/50 flex flex-col sm:flex-row justify-between items-center text-[11px] text-[#FFF9F2]/60 font-sans space-y-3 sm:space-y-0">
        <p>&copy; {currentYear} AasCreation. All rights reserved.</p>
        <div className="flex flex-wrap gap-4 sm:gap-6 justify-center">
          <Link href="/privacy-policy" className="hover:text-[#D99B8A] transition-colors">Privacy Policy</Link>
          <Link href="/terms-and-conditions" className="hover:text-[#D99B8A] transition-colors">Terms of Service</Link>
          <Link href="/shipping-policy" className="hover:text-[#D99B8A] transition-colors">Shipping Policy</Link>
          <Link href="/refund-policy" className="hover:text-[#D99B8A] transition-colors">Refunds & Returns</Link>
        </div>
      </div>
    </footer>
  );
}
