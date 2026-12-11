import React from "react";
import PolicyLayout from "@/components/Policy/PolicyLayout";
import { getCanonicalUrl, siteConfig } from "@/lib/seo";
import { generateBreadcrumbSchema, serializeJsonLd } from "@/lib/schema";
import { contactConfig } from "@/lib/contact";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund and Cancellation Policy | AaaS Atelier",
  description: "Read our balance refund terms, cancellation timelines, and damage reporting instructions at AaaS Atelier.",
  alternates: {
    canonical: getCanonicalUrl("/refund-policy"),
  },
  openGraph: {
    title: "Refund and Cancellation Policy | AaaS Atelier",
    description: "Read details about returns, pre-dispatch cancellations, customized order exceptions, and Razorpay refunds.",
  },
};

export default function RefundPolicyPage() {
  const lastUpdatedDate = "July 18, 2026";
  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: "Home", item: siteConfig.url },
    { name: "Refund & Cancellation Policy", item: `${siteConfig.url}/refund-policy` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbsSchema) }}
      />
      <PolicyLayout title="Refund & Cancellation Policy" lastUpdated={lastUpdatedDate}>
      <div className="space-y-6 font-sans text-sm md:text-base leading-relaxed text-[#3B241C]/85">
        
        <p>
          At AaaS, we put our heart into creating unique handmade crochet products for you. Because of the bespoke, artisanal nature of our creations, we follow a balanced return, cancellation, and refund process.
        </p>

        {/* Section 1 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            1. Order Cancellations
          </h3>
          <p>
            You can request a cancellation and a full refund within <strong>12 hours</strong> of placing your order, provided the piece has not yet entered production or been packed for delivery.
          </p>
          <p className="mt-2">
            Once an order is packed or dispatched, we cannot accept cancellation requests. To request a cancellation, please email us with your Order Number as soon as possible.
          </p>
        </div>

        {/* Section 2 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            2. Damaged or Incorrect Products
          </h3>
          <p>
            In the rare event that your handmade creation arrives damaged in transit or if we deliver the wrong design:
          </p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Please contact us within <strong>24 hours</strong> of receiving the parcel.</li>
            <li>We request you to share clear photographs or a short video showing the damaged package/item or wrong product. A parcel opening video is highly appreciated to help us raise damage claims with courier agencies.</li>
            <li>Upon verifying the issue, we will craft and dispatch a replacement item at no additional charge. If a replacement cannot be made (e.g. out of yarn stock), we will issue a full refund.</li>
          </ul>
        </div>

        {/* Section 3 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            3. Customized & Personalized Items
          </h3>
          <p>
            Orders for customized crochet heirlooms and bespoke colorways cannot be cancelled or returned once crocheting has started. This is because these pieces are handcrafted specifically to your requirements and cannot be restocked. They are only eligible for replacement or refund if damaged during transit.
          </p>
        </div>

        {/* Section 4 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            4. Nature of Handmade Art
          </h3>
          <p>
            Please note that minor stitch variations, slight nuances in organic yarn coloring, and artisanal handmade details are normal characteristics of handmade items. We do not accept returns or refunds based on these organic variances.
          </p>
        </div>

        {/* Section 5 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            5. Refund Process & Timelines
          </h3>
          <p>
            Once a cancellation request or a damage-related refund is approved:
          </p>
          <p className="mt-2">
            The refund will be processed back to the original source bank account or credit card utilized during checkout. Payments are routed back securely via <strong>Razorpay</strong> and typically reflect in your account within <strong>5 to 7 business days</strong> (depending on bank settlement schedules).
          </p>
        </div>

        {/* Section 6 */}
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-[#541B1B] text-lg md:text-xl border-b border-[#D9C4B0] pb-2">
            6. Get In Touch
          </h3>
          <p>
            For refund queries or to submit proof of damage, please reach out to us:
          </p>
          <div className="bg-[#F8EEE2] p-4 rounded-xl border border-[#D9C4B0] mt-2 space-y-1 font-sans text-sm">
            <p><strong>Email:</strong> <a href={`mailto:${contactConfig.supportEmail}`} className="underline text-[#541B1B] hover:text-[#722F37]">{contactConfig.supportEmail}</a></p>
            <p><strong>Instagram:</strong> <a href={contactConfig.instagramUrl} target="_blank" rel="noopener noreferrer" className="underline text-[#541B1B] hover:text-[#722F37]">{contactConfig.instagramHandle}</a></p>
          </div>
        </div>

      </div>
    </PolicyLayout>
    </>
  );
}
