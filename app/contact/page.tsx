import ContactForm from "./ContactForm";
import { inquiryDelivery } from "@/lib/email/inquiry";

export const dynamic = "force-dynamic";

export default function ContactPage() {
  return <ContactForm emailEnabled={Boolean(inquiryDelivery())} />;
}
