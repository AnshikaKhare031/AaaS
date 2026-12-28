import { Resend } from "resend";
import { contactConfig } from "@/lib/contact";
import { renderCustomerOrderHtml, renderAdminOrderHtml } from "./templates";
import { sendWithRetry } from "./retry";
import type { Order } from "@/types/order";

export async function sendOrderEmails(order: Order): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim() || process.env.FROM_EMAIL?.trim();
  const replyTo = process.env.RESEND_REPLY_TO?.trim() || contactConfig.supportEmail || undefined;
  const admin = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();

  if (!apiKey || !from) {
    console.warn("Order notifications skipped. Configure Resend and the sender address.");
    return;
  }

  const sender = from;
  const resend = new Resend(apiKey);
  async function notify(recipient: "customer" | "admin", to?: string) {
    if (!to) {
      console.warn("Missing notification recipient", recipient);
      return;
    }
    try {
      const customer = recipient === "customer";
      const payload = {
        from: sender, to, replyTo,
        subject: customer ? "Your AasCreation Order is Confirmed 🎉" : "New Order Received - " + order.order_number,
        html: customer ? renderCustomerOrderHtml(order) : renderAdminOrderHtml(order),
      };
      const idempotencyKey = "order/" + order.id + "/" + recipient;
      const accepted = await sendWithRetry(() => resend.emails.send(payload, { idempotencyKey }));
      if (!accepted) console.error("Order email was not accepted", recipient, order.id);
    } catch {
      console.error("Order notification failed", recipient, order.id);
    }
  }

  await Promise.all([notify("customer", order.email || order.customer_email), notify("admin", admin)]);
}
