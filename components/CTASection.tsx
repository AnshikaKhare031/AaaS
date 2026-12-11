"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Instagram, Mail, Check } from "lucide-react";
import { contactConfig, getWhatsAppLink } from "@/lib/contact";

function WhatsAppIcon({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="currentColor"
    >
      <title>WhatsApp</title>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.455 5.703 1.458h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export default function CTASection() {
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscribeFeedback, setSubscribeFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setSubscribeFeedback({ type: "error", text: "Please enter a valid email address." });
      return;
    }

    const subject = encodeURIComponent("Atelier Dispatch Newsletter Subscription");
    const body = encodeURIComponent(
      `Hello AaaS Atelier,\n\nPlease add ${trimmed} to the Atelier Dispatch newsletter list.\n`
    );
    window.location.href = `mailto:${contactConfig.supportEmail}?subject=${subject}&body=${body}`;
    setIsSubscribed(true);
    setSubscribeFeedback({
      type: "success",
      text: `Your email client has been opened to confirm ${trimmed}. You can also write directly to ${contactConfig.supportEmail}.`,
    });
  };

  const contactMethods = [
    {
      icon: WhatsAppIcon,
      title: "WhatsApp Direct",
      label: contactConfig.whatsAppDisplay,
      description: "Chat directly with our artisan on WhatsApp for orders, questions, and sizing inquiries.",
      href: getWhatsAppLink("Hi AaaS! I have a question about your crochet creations."),
      btnText: "Start Conversation",
      ariaLabel: `Contact AaaS on WhatsApp at ${contactConfig.whatsAppDisplay}`,
    },
    {
      icon: Instagram,
      title: contactConfig.instagramHandle,
      label: "Instagram",
      description: "Discover new crochet drops, behind-the-scenes stitching, and studio glimpses.",
      href: contactConfig.instagramUrl,
      btnText: "Follow Journey",
      ariaLabel: `Follow AaaS on Instagram at ${contactConfig.instagramHandle}`,
    },
    {
      icon: Mail,
      title: "Studio Mailbox",
      label: contactConfig.supportEmail,
      description: "Send inquiries for collections, corporate gifting, or detailed queries.",
      href: `mailto:${contactConfig.supportEmail}?subject=AaaS%20Atelier%20Inquiry`,
      btnText: "Send Email",
      ariaLabel: `Send email to AaaS at ${contactConfig.supportEmail}`,
    },
  ];

  return (
    <section id="contact" className="py-20 md:py-32 bg-[#F8EEE2] relative overflow-hidden scroll-mt-20 border-t border-[#D9C4B0]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 relative z-10">
        
        {/* Blush Beige Newsletter Block */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="bg-[#EBCDB8] rounded-3xl p-8 sm:p-12 md:p-14 mb-20 md:mb-24 relative overflow-hidden border border-[#D9C4B0] shadow-xs"
        >
          {/* Antique Gold subtle star accents */}
          <div className="absolute top-6 right-8 text-[#B58A58] text-xl select-none" aria-hidden="true">✦</div>
          <div className="absolute bottom-6 left-8 text-[#B58A58] text-lg select-none" aria-hidden="true">✦</div>
          
          <div className="max-w-2xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF9F2]/80 text-[10px] tracking-[0.24em] uppercase text-[#541B1B] font-medium font-sans">
              <span className="text-[#B58A58]">✦</span>
              <span>Atelier Dispatch</span>
            </div>
            
            <h3 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#541B1B] font-light tracking-tight">
              Stories from the Atelier
            </h3>
            
            <p className="text-sm sm:text-base text-[#3B241C] font-sans font-light leading-relaxed max-w-lg mx-auto opacity-90">
              Subscribe to receive intimate updates on new one-of-a-kind crochet drops, seasonal yarn colorways, and artisan notes.
            </p>

            <form onSubmit={handleSubscribe} className="pt-2 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (isSubscribed) setIsSubscribed(false);
                  if (subscribeFeedback) setSubscribeFeedback(null);
                }}
                placeholder="Enter your email address"
                className="flex-grow px-5 py-3.5 rounded-full bg-[#FFF9F2] text-sm text-[#3B241C] placeholder-[#8B454B]/70 border border-[#D9C4B0] focus:outline-none focus:border-[#541B1B] transition-colors font-sans shadow-2xs"
              />
              <button
                type="submit"
                className="px-7 py-3.5 rounded-full bg-[#541B1B] hover:bg-[#722F37] text-[#FFF9F2] text-xs font-medium uppercase tracking-[0.18em] font-sans transition-all duration-200 shrink-0 cursor-pointer shadow-xs hover:shadow-md"
              >
                {isSubscribed ? (
                  <span className="flex items-center gap-1.5 justify-center">
                    <Check size={14} /> Opened Mail
                  </span>
                ) : (
                  <span>Subscribe</span>
                )}
              </button>
            </form>
            {subscribeFeedback && (
              <p
                className={`text-xs font-sans pt-1 ${
                  subscribeFeedback.type === "error" ? "text-[#A83232]" : "text-[#541B1B]"
                }`}
              >
                {subscribeFeedback.text}
              </p>
            )}
          </div>
        </motion.div>

        {/* Contact Atelier Heading */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="space-y-4 flex flex-col items-center text-center mb-12 md:mb-16"
        >
          <div className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#B58A58]" />
            <span className="text-[10px] uppercase tracking-[0.24em] font-medium text-[#8B454B] font-sans">
              Direct Atelier Contact
            </span>
          </div>
          
          <h2 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-light tracking-tight text-[#541B1B] leading-[1.12]">
            CONNECT WITH OUR ATELIER
          </h2>
          
          <p className="text-[#3B241C] text-sm sm:text-base max-w-xl leading-relaxed font-sans font-light opacity-85">
            Have questions about our collections, sizing, or caring for your handmade pieces? We are always happy to chat directly.
          </p>
        </motion.div>

        {/* Contact Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 max-w-5xl mx-auto">
          {contactMethods.map((method, idx) => {
            const Icon = method.icon;
            return (
              <motion.a
                key={idx}
                href={method.href}
                target={method.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={method.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                aria-label={method.ariaLabel}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: idx * 0.12 }}
                className="group block p-6 md:p-8 bg-[#FFF9F2] border border-[#D9C4B0] rounded-2xl transition-all duration-300 hover:border-[#541B1B] hover:shadow-[0_8px_24px_rgba(84,27,27,0.06)] hover:-translate-y-0.5 active:translate-y-0"
              >
                <div className="flex flex-col h-full justify-between space-y-6">
                  <div className="space-y-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#F8EEE2] border border-[#D9C4B0]/60 flex items-center justify-center text-[#541B1B] group-hover:bg-[#541B1B] group-hover:text-[#FFF9F2] group-hover:border-[#541B1B] transition-colors duration-300">
                      <Icon size={19} />
                    </div>
                    <div>
                      <h3 className="font-serif text-xl font-medium text-[#541B1B]">{method.title}</h3>
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#8B454B] font-sans font-medium mt-0.5">{method.label}</p>
                    </div>
                    <p className="text-[#3B241C] text-xs sm:text-sm font-sans font-light leading-relaxed opacity-80">
                      {method.description}
                    </p>
                  </div>

                  <div className="pt-2 flex items-center text-xs font-sans font-medium uppercase tracking-[0.16em] text-[#541B1B] group-hover:text-[#722F37] transition-colors duration-200">
                    <span>{method.btnText}</span>
                    <span className="ml-1.5 transform transition-transform duration-200 group-hover:translate-x-1 text-[#B58A58]">&rarr;</span>
                  </div>
                </div>
              </motion.a>
            );
          })}
        </div>

        <p className="text-[10px] uppercase tracking-[0.22em] text-[#8B454B]/80 text-center pt-10 md:pt-14 font-sans font-medium">
          Thoughtfully crafted • Inquiries answered within 24 hours
        </p>
      </div>
    </section>
  );
}
