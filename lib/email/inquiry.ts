import { contactConfig } from "@/lib/contact";

// Only the server reads delivery credentials. The form receives a boolean.
export function inquiryDelivery() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim() || process.env.FROM_EMAIL?.trim();
  const to = contactConfig.supportEmail || process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  return key && from && to ? { key, from, to } : null;
}
