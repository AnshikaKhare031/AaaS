import Image from "next/image";

interface BrandLogoProps {
  square?: boolean;
  compact?: boolean;
  priority?: boolean;
}

export default function BrandLogo({ square, compact, priority }: BrandLogoProps) {
  return (
    <Image
      src={square ? "/images/aascreation-logo.png" : "/images/aascreation-header.webp"}
      width={square ? 512 : 940}
      height={square ? 512 : 192}
      alt="AasCreation Handmade Crochet"
      priority={priority}
      className={square
        ? "inline-block w-40 h-auto rounded-xl"
        : "block h-auto mix-blend-multiply " + (compact ? "w-40" : "w-[min(52vw,210px)] sm:w-[224px]")}
    />
  );
}
