"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Mail, Send, CheckCircle2, Heart } from "lucide-react";
import { contactConfig, getWhatsAppLink } from "@/lib/contact";

export default function ContactForm({ emailEnabled }: { emailEnabled: boolean }) {
  const useWhatsApp = !emailEnabled && contactConfig.isWhatsAppConfigured;
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [sent, setSent] = useState(false);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    if (useWhatsApp) {
      const draft = [formData.subject.trim(), formData.message.trim()].filter(Boolean).join("\n\n");
      if (!formData.message.trim() || !formData.name.trim()) {
        setError("Please add your name and message.");
        return;
      }
      // Let the customer review and send the draft in WhatsApp. Omit the email address.
      const url = getWhatsAppLink(formData.name.trim() + "\n" + draft);
      if (url.length > 2000) {
        setError("This draft is too long for a WhatsApp link. Please shorten it or copy it into the chat.");
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
      setError("");
      return;
    }
    setSending(true);
    setError("");
    const website = new FormData(e.currentTarget).get("website");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, website }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 429) {
        setError("Too many messages. Please wait ten minutes or contact us on WhatsApp.");
      } else if (response.status === 400 || response.status === 413) {
        setError("Check your name, email and message, then try again.");
      } else if (response.ok && (await response.json()).success) {
        setSent(true);
        setFormData({ name: "", email: "", subject: "", message: "" });
      } else {
        setError("We couldn’t send your message. Please contact us on WhatsApp.");
      }
    } catch {
      setError("We couldn’t confirm delivery. Please try again or contact us on WhatsApp.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8EEE2] text-[#3B241C] pt-32 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Navigation Breadcrumb */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#8B454B] hover:text-[#541B1B] transition-colors mb-8 font-sans"
        >
          <ArrowLeft size={12} />
          <span>Back to Shop</span>
        </Link>

        {/* Header Block */}
        <div className="text-center mb-14 space-y-3">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#B58A58] font-sans font-medium">
            ✦ Contact Us ✦
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-[#541B1B] font-light tracking-tight">
            GET IN TOUCH
          </h1>
          <p className="text-sm sm:text-base text-[#3B241C]/80 max-w-md mx-auto font-sans font-light leading-relaxed">
            Have a question about a piece, sizing, or caring for your handmade knitwear? We are here to help.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Left Column: Direct channels */}
          <div className="md:col-span-5 space-y-4">
            {/* WhatsApp Card */}
            <a
              href={getWhatsAppLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-[#FFF9F2] rounded-2xl border border-[#D9C4B0] p-6 hover:border-[#541B1B] transition-all group shadow-xs"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[#52734D]/15 text-[#52734D] flex items-center justify-center shrink-0">
                  <MessageCircle size={20} />
                </div>
                <div className="space-y-1">
                  <h3 className="font-serif text-lg text-[#541B1B] font-medium group-hover:text-[#722F37] transition-colors">
                    Chat on WhatsApp
                  </h3>
                  <p className="text-xs text-[#3B241C]/70 leading-relaxed font-sans">
                    Fastest response for order status, inquiries, and questions.
                  </p>
                  <p className="text-xs font-medium text-[#541B1B] pt-1 font-sans">
                    {contactConfig.whatsAppDisplay}
                  </p>
                </div>
              </div>
            </a>

            {/* Email Card */}
            <a
              href={contactConfig.supportEmail ? `mailto:${contactConfig.supportEmail}` : "#name"}
              className="block bg-[#FFF9F2] rounded-2xl border border-[#D9C4B0] p-6 hover:border-[#541B1B] transition-all group shadow-xs"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[#722F37]/15 text-[#722F37] flex items-center justify-center shrink-0">
                  <Mail size={20} />
                </div>
                <div className="space-y-1">
                  <h3 className="font-serif text-lg text-[#541B1B] font-medium group-hover:text-[#722F37] transition-colors">
                    {useWhatsApp ? "Write to us" : "Email Correspondence"}
                  </h3>
                  <p className="text-xs text-[#3B241C]/70 leading-relaxed font-sans">
                    Send us detailed inquiries, collaboration proposals, or press notes.
                  </p>
                  <p className="text-xs font-medium text-[#541B1B] pt-1 font-sans">
                    {contactConfig.supportEmail || "Write to us"}
                  </p>
                </div>
              </div>
            </a>

            {/* Handcrafted Promise */}
            <div className="bg-[#EBCDB8]/30 rounded-2xl border border-[#D9C4B0] p-6 space-y-2">
              <div className="flex items-center gap-2 text-[#541B1B]">
                <Heart size={15} className="text-[#8B454B]" />
                <span className="font-serif text-base font-medium">Crafted with Intention</span>
              </div>
              <p className="text-xs text-[#3B241C]/80 leading-relaxed font-sans font-light">
                Each stitch is crafted by hand in India using selected organic cotton and premium yarn. We’re happy to help with any questions.
              </p>
            </div>
          </div>

          {/* Right Column: Contact form */}
          <div className="md:col-span-7 bg-[#FFF9F2] rounded-2xl border border-[#D9C4B0] p-8 shadow-xs">
            {sent ? (
              <div className="text-center py-10 space-y-4 animate-fadeIn">
                <div className="w-12 h-12 rounded-full bg-[#52734D]/15 text-[#52734D] flex items-center justify-center mx-auto">
                  <CheckCircle2 size={24} />
                </div>
                <h3 className="font-serif text-2xl text-[#541B1B]">Message Sent</h3>
                <p className="text-xs text-[#3B241C]/70 font-sans font-light leading-relaxed">
                  Thank you for getting in touch. We’ll reply to your email.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-xs uppercase tracking-[0.15em] font-medium text-[#541B1B] hover:underline pt-2 font-sans cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5 font-sans">
                <input hidden name="website" autoComplete="off" tabIndex={-1} />
                <h2 className="font-serif text-xl sm:text-2xl text-[#541B1B] font-normal border-b border-[#D9C4B0] pb-3">
                  Write to Us
                </h2>

                <div className="space-y-1.5">
                  <label htmlFor="name" className="text-[11px] uppercase tracking-[0.15em] font-medium text-[#8B454B]">
                    Your Name <span className="text-[#A83232]">*</span>
                  </label>
                  <input
                    type="text"
                    id="name" maxLength={100}
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter your name"
                    className="w-full px-4 py-3 rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] text-sm text-[#3B241C] placeholder-[#3B241C]/40 focus:outline-none focus:border-[#541B1B] focus:ring-1 focus:ring-[#541B1B] transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-[11px] uppercase tracking-[0.15em] font-medium text-[#8B454B]">
                    Email Address {!useWhatsApp && <span className="text-[#A83232]">*</span>}
                  </label>
                  <input
                    type="email"
                    id="email" maxLength={254}
                    required={!useWhatsApp}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full px-4 py-3 rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] text-sm text-[#3B241C] placeholder-[#3B241C]/40 focus:outline-none focus:border-[#541B1B] focus:ring-1 focus:ring-[#541B1B] transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="subject" className="text-[11px] uppercase tracking-[0.15em] font-medium text-[#8B454B]">
                    Subject
                  </label>
                  <input
                    type="text"
                    id="subject" maxLength={150}
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="How can we assist you?"
                    className="w-full px-4 py-3 rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] text-sm text-[#3B241C] placeholder-[#3B241C]/40 focus:outline-none focus:border-[#541B1B] focus:ring-1 focus:ring-[#541B1B] transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="message" className="text-[11px] uppercase tracking-[0.15em] font-medium text-[#8B454B]">
                    Message <span className="text-[#A83232]">*</span>
                  </label>
                  <textarea
                    id="message" maxLength={4000}
                    required
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Write your note here..."
                    className="w-full px-4 py-3 rounded-xl border border-[#D9C4B0] bg-[#FFF9F2] text-sm text-[#3B241C] placeholder-[#3B241C]/40 focus:outline-none focus:border-[#541B1B] focus:ring-1 focus:ring-[#541B1B] transition-all resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full py-4 rounded-full bg-[#541B1B] hover:bg-[#722F37] text-[#FFF9F2] text-xs font-medium uppercase tracking-[0.2em] transition-all duration-300 shadow-xs hover:shadow-md flex items-center justify-center gap-2 cursor-pointer font-sans"
                >
                  <Send size={13} />
                  <span>{useWhatsApp ? "Review in WhatsApp" : sending ? "Sending…" : "Send Message"}</span>
                </button>
                {useWhatsApp && <p className="text-xs text-[#8B454B]">WhatsApp will open with your name, subject and message. Your email stays here. Tap Send in the chat to finish.</p>}
                {error && <p role="alert" className="text-sm text-[#A83232]">{error}</p>}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
