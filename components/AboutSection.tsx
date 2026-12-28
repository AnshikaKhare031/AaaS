import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Flower } from "lucide-react";

export default function AboutSection() {
  return (
    <section id="about" aria-labelledby="story-title" className="scroll-mt-20 bg-[#fbf2e7]">
      <div className="mx-auto grid w-[88%] max-w-[1200px] items-center gap-10 py-12 md:grid-cols-2 md:gap-[8%] md:py-20 lg:py-24">
        <div className="relative mx-auto w-full max-w-[540px] scale-[1.04] pb-[8%] pr-[12%] md:scale-110">
          <Image
            src="/images/crochet-rose.webp"
            alt="Hands crocheting a burgundy rose with a gold hook"
            width={1080}
            height={1080}
            className="w-full rounded-2xl"
          />
          <div className="absolute bottom-0 right-0 w-[37%] rotate-[6deg] bg-[#fffdf8] p-[1.6%] pb-[3.6%] shadow-[0_8px_24px_#49220f24]">
            <span aria-hidden="true" className="absolute -top-[4%] left-1/4 h-[9%] w-1/2 -rotate-[11deg] bg-[#e5cc9f]/70" />
            <Image
              src="/images/potli.webp"
              alt="The finished ivory potli bag trimmed with burgundy crochet roses"
              width={1099}
              height={1431}
              className="w-full"
            />
          </div>
        </div>

        <div className="max-w-[30rem]">
          <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[.22em] text-wine">
            <Flower size={18} strokeWidth={1.5} aria-hidden="true" /> Our story
          </p>
          <h2 id="story-title" className="mt-5 font-serif text-[clamp(2.1rem,10.3vw,4rem)] md:text-[clamp(2.1rem,4.45vw,4rem)] font-[420] leading-[1.06] tracking-[-.02em] [word-spacing:.025em]">
            From my hands<br />
            <em className="text-[#973f42]">to yours.</em>
          </h2>
          <div className="mt-6 space-y-4 text-pretty text-[15px] leading-[1.8] text-[#60443a] lg:text-base lg:leading-[1.8]">
            <p>
              Between caring for my family and looking after our home, I found a little time for myself with a crochet hook and a ball of yarn.
            </p>
            <p>
              I loved watching a few loops turn into a petal, then a rose, then a whole row of roses around a bag. That’s how AasCreation grew, one small piece at a time.
            </p>
          </div>
          <Link href="/contact" className="group mt-6 inline-flex min-h-11 items-center gap-3 border-b border-wine text-sm font-semibold hover:text-wine">
            Get in touch
            <ArrowUpRight size={17} aria-hidden="true" className="motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
