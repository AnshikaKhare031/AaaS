import Link from "next/link";

export default function MarqueeBanner() {
  return (
    <Link href="/shipping-policy" className="flex items-center justify-center gap-3 h-8 bg-[#69212b] text-cream text-[11px] sm:text-xs tracking-wider font-medium">
      <span aria-hidden="true">✦</span> Made to order · Shipping across India <span aria-hidden="true">✦</span>
    </Link>
  );
}
