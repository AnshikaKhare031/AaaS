import React from "react";
import PolicyLayout from "@/components/Policy/PolicyLayout";
import { getCanonicalUrl, siteConfig } from "@/lib/seo";
import { generateBreadcrumbSchema, serializeJsonLd } from "@/lib/schema";
import { contactConfig } from "@/lib/contact";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Learn how we handle, process, and protect your order details and shipping information at AasCreation.",
  alternates: {
    canonical: getCanonicalUrl("/privacy-policy"),
  },
  openGraph: {
    title: "Privacy Policy | AasCreation",
    description: "Read our privacy guidelines regarding order tracking, secure Razorpay checkout, and personal data protection.",
  },
};

export default function PrivacyPolicyPage() {
  const lastUpdatedDate = "July 18, 2026";
  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: "Home", item: siteConfig.url },
    { name: "Privacy Policy", item: `${siteConfig.url}/privacy-policy` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbsSchema) }}
      />
      <PolicyLayout title="Privacy Policy" lastUpdated={lastUpdatedDate}>
      <div className="space-y-6 font-sans text-sm md:text-base leading-relaxed text-[#3B241C]/85">
        
        <p>
          At AasCreation, we respect your privacy and are committed to protecting the personal data you share with us. This policy describes how we collect, use, and safeguard your information when you browse our catalog, use the shopping cart, and place orders.
        </p>

        {/* Section 1 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            1. Information We Collect
          </h3>
          <p>
            To process your orders and provide a seamless shopping experience, we collect specific personal details when you initiate checkout:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li><strong>Customer Contact Details:</strong> Full Name, Email Address, and Phone Number.</li>
            <li><strong>Shipping Destination:</strong> House/Flat details, Street, Landmark (optional), City, State, and PIN Code.</li>
            <li><strong>Shopping bag:</strong> The products you add to your bag.</li>
          </ul>
        </div>

        {/* Section 2 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            2. How We Use Your Information
          </h3>
          <p>
            Your details are used strictly for fulfillment and business operations:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li><strong>Fulfillment:</strong> To pack and dispatch your handmade creations to your specified shipping address.</li>
            <li><strong>Communication:</strong> To send order confirmation notifications, verification details, and shipment tracking codes.</li>
            <li><strong>Courier Sharing:</strong> We share your delivery details (Name, Address, and Phone Number) with trusted shipping partners solely to complete delivery.</li>
          </ul>
        </div>

        {/* Section 3 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            3. Secure Payment Processing
          </h3>
          <p>
            We process customer checkouts securely using <strong>Razorpay</strong>.
          </p>
          <p className="mt-2">
            All credit card, debit card, UPI, and banking details are captured directly by Razorpay&apos;s secure payment gateway interface. <strong>AasCreation does not collect, access, or store any card numbers, account passwords, or transaction pins on our servers.</strong>
          </p>
        </div>

        {/* Section 4 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            4. Cart Persistence & Analytics
          </h3>
          <p>
            We utilize standard browser local storage (<code className="px-1.5 py-0.5 rounded bg-[#EBCDB8]/40 text-[#541B1B] text-xs font-mono">localStorage</code>) to persist your shopping cart items across tab updates or system refreshes. This data does not contain identifiable credentials and remains strictly within your browser. We do not use intrusive tracking cookies.
          </p>
        </div>

        {/* Section 5 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            5. Your Rights & Data Protection
          </h3>
          <p>
            You have the right to request a copy of the order records we hold for your purchases, or to request correction or removal of your contact details from our records. To submit a request, or if you have any questions regarding your data security, please contact us.
          </p>
        </div>

        {/* Section 6 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            6. Contact for Privacy Concerns
          </h3>
          <p>
            For any queries or concerns regarding this Privacy Policy, please reach out to us at:
          </p>
          <div className="bg-[#F8EEE2] p-4 rounded-xl border border-[#D9C4B0] mt-2 space-y-1 font-sans text-sm">
            <p><strong>Contact:</strong> <a href={contactConfig.isEmailConfigured ? `mailto:${contactConfig.supportEmail}` : "/contact"} className="underline text-[#541B1B] hover:text-[#722F37]">{contactConfig.supportEmail || "Get in touch"}</a></p>
            <p><strong>Instagram:</strong> <a href={contactConfig.instagramUrl} target="_blank" rel="noopener noreferrer" className="underline text-[#541B1B] hover:text-[#722F37]">{contactConfig.instagramHandle}</a></p>
          </div>
        </div>

      </div>
    </PolicyLayout>
    </>
  );
}
