import { escapeHtml as escape, labelStyle, mailLayout, table } from "./layout.mjs";

export type Notice = "welcome" | "shipped" | "delivered" | "cancelled" | "refunded";

export type EmailJob = {
  id: string;
  kind: Notice;
  recipient: string;
  order_number?: string;
  tracking_number?: string;
  carrier_name?: string;
};

export function validOrigin(origin: string) {
  return URL.canParse(origin) && origin.startsWith("https:") &&
    new URL(origin).origin === origin.replace(/\/$/, "");
}

export function renderNotice(job: EmailJob, origin: string) {
  if (!validOrigin(origin)) throw Error("Set an HTTPS storefront origin");
  const site = new URL(origin);
  const number = job.order_number?.trim() ?? "";
  if (job.kind !== "welcome" && (!number || /[\r\n]/.test(number))) throw Error("Missing order number");
  const order = "order " + number;
  const tracking = job.tracking_number?.trim();
  const details = tracking ? " Tracking number" + (job.carrier_name ? " (" + job.carrier_name + ")" : "") + ": " + tracking + "." : "";
  const messages = {
    welcome: ["Welcome to AasCreation", "Your email is verified. You can now save delivery addresses and follow your orders from your account."],
    shipped: ["Your AasCreation " + order + " has shipped", "Your parcel is on its way." + details + " Sign in and use your order number and email to check its progress."],
    delivered: ["Your AasCreation " + order + " was marked delivered", "We hope you enjoy your handmade pieces. If your parcel hasn’t arrived, please reply so we can help."],
    cancelled: ["Your AasCreation " + order + " was cancelled", "Your order has been cancelled. If a refund applies, we’ll email you separately when it’s processed."],
    refunded: ["Refund processed for AasCreation " + order, "A refund has been processed for this order. Your bank may take some time to show the credit."],
  };
  const [subject, body] = messages[job.kind];
  const [path, label] = job.kind === "shipped" ? ["/track-order", "Track your order"]
    : job.kind === "welcome" ? ["/products", "Shop all"] : ["/contact", "Contact us"];
  const link = site.origin + path;
  const text = [subject, body, label + ": " + link, "AasCreation"].join("\n\n");
  const titles = {
    welcome: "Welcome to<br><em>AasCreation.</em>",
    shipped: "It’s <em>on its way!</em>",
    delivered: "Marked <em>delivered.</em>",
    cancelled: "Order cancelled",
    refunded: "Refund processed",
  };
  const progress = job.kind === "shipped" || job.kind === "delivered"
    ? '<table ' + table + '><tr>' + ["Confirmed", "Shipped", "Delivered"].map((step, index) => {
        const done = index < 2 || job.kind === "delivered";
        return `<td align="center" width="33%" style="border-top:4px solid ${done ? "#812b3c" : "#e5d4c3"};padding-top:10px;font:13px Arial,sans-serif;color:${done ? "#702333" : "#776457"}">${step}</td>`;
      }).join("") + "</tr></table>" : "";
  const trackingCard = job.kind === "shipped" && tracking
    ? `<div style="margin-top:24px;padding:18px;background:#f9f2e9;text-align:center;border-radius:12px">
        <div style="${labelStyle}">Tracking number</div>
        <strong>${escape(tracking)}</strong>${job.carrier_name ? "<br>" + escape(job.carrier_name) : ""}</div>` : "";
  const html = mailLayout({
    origin: site.origin, preview: subject, label: job.kind === "welcome" ? "Email verified" : order,
    title: titles[job.kind], intro: job.kind === "shipped" ? "Sign in and enter your order number and email to track your parcel." : body,
    photo: job.kind === "welcome" ? "potli.webp" : "",
    content: progress + trackingCard, link: path, action: label,
  });
  return { subject, text, html };
}

export function validMailbox(value: string) {
  return /^[^\s<>,;@]+@[^\s<>,;@]+\.[^\s<>,;@]+$/.test(value);
}
