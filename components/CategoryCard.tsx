import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CategoryConfig } from "@/lib/constants/categories";

const photos: Record<string, string> = { handbags: "tote", keychains: "peacock", accessories: "marigold" };

export default function CategoryCard({ category }: { category: CategoryConfig }) {
  return (
    <Link href={`/category/${category.slug}`} className="group block">
      <div className="relative overflow-hidden rounded-xl aspect-square">
        <Image fill src={`/images/${photos[category.slug]}.webp`} alt="" sizes="(min-width:640px) 33vw, 100vw"
          className="object-cover motion-safe:transition-transform duration-700 group-hover:scale-105"/>
      </div>
      <h3 className="flex justify-between items-center mt-4 font-serif text-2xl lg:text-[1.75rem] font-[450] tracking-tight">
        {category.name}<ArrowUpRight size={21}/>
      </h3>
    </Link>
  );
}
