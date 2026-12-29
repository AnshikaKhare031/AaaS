import type { Order } from "@/types/order";
import { escapeHtml as esc, labelStyle, mailLayout, table } from "./layout.mjs";

const money = (amount: number) => "₹" + amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });

function siteOrigin() {
  const url = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (url && URL.canParse(url) && new URL(url).protocol === "https:") return new URL(url).origin;
  return "https://aaas-vert.vercel.app";
}

function productImage(src: string | undefined, origin: string) {
  if (!src || !URL.canParse(src, origin)) return "";
  const url = new URL(src, origin);
  const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (url.origin !== origin && !(storage && URL.canParse(storage) && url.origin === new URL(storage).origin &&
    url.pathname.startsWith("/storage/v1/object/public/"))) return "";
  if (url.protocol !== "https:" || url.username || url.password) return "";
  return `<td width="76"><img class="item" src="${esc(url.href)}" alt="" width="62" height="68"
    style="display:block;border-radius:9px;object-fit:cover;background:#f9ecde"></td>`;
}

function summary(order: Order, origin: string, admin: boolean) {
  const date = new Date(order.created_at).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: admin ? "short" : undefined,
  });
  const items = order.items.map(({ product, quantity }) => `
    <tr><td style="padding:12px 0;border-bottom:1px solid #eadacc">
    <table ${table}><tr>${productImage(product.image_url || product.images?.[0], origin)}
    <td style="font:18px/24px Georgia,serif;color:#591c25">${esc(product.title || product.name || "Item")}
    <div style="font:13px/21px Arial,sans-serif;color:#775c52">${product.category ? esc(product.category) + " &middot; " : ""}Qty ${esc(quantity)}</div></td>
    <td align="right" style="padding-left:6px;font:bold 14px Arial,sans-serif">${money(product.price * quantity)}</td>
    </tr></table></td></tr>`).join("");
  const discount = Number(order.discount_amount || 0);
  const shipping = Math.round((order.total - order.subtotal + discount) * 100) / 100;
  const row = (name: string, value: string) => `<tr><td>${name}</td><td align="right">${value}</td></tr>`;
  const address = [
    [order.house_flat, order.street].filter(Boolean).join(", "),
    order.landmark, [order.city, order.state].filter(Boolean).join(", ") + (order.pin_code ? " " + order.pin_code : ""),
    order.phone, order.email,
  ].filter(Boolean).map(esc).join("<br>");
  return `<table ${table}><tr><td style="${labelStyle}">Order ${esc(order.order_number)}</td>
    <td align="right" style="font:13px Arial,sans-serif;color:#75574c">${esc(date)}</td></tr></table>
    <table ${table} style="margin-top:6px">${items}</table>
    <table ${table} style="margin:14px 0;font:14px/25px Arial,sans-serif">
    ${row("Subtotal", money(order.subtotal))}
    ${discount ? row("Discount", "−" + money(discount)) : ""}
    ${row("Shipping", shipping ? money(shipping) : "Free")}
    </table>
    <table ${table} style="border-top:1px solid #eadacc;font:bold 18px/50px Arial,sans-serif;color:#591c25">
    ${row("Total paid", money(order.total))}</table>
    <div style="background:#f9f2e9;padding:18px 20px;border-radius:12px;font:14px/21px Arial,sans-serif">
    <div style="${labelStyle};margin-bottom:7px">Deliver to</div>
    <strong>${esc(order.customer_name)}</strong><br>${address}</div>`;
}

export function renderCustomerOrderHtml(order: Order) {
  const origin = siteOrigin();
  const first = order.customer_name?.trim().split(/\s+/)[0];
  return mailLayout({
    origin, preview: "Your AasCreation order " + order.order_number + " is confirmed. Estimated delivery in 10–12 business days.",
    label: "Order confirmed", title: "Thank you" + (first && first !== "Customer" ? ",<br><em>" + esc(first) + "!</em>" : "!"),
    intro: "We’ve received your payment. Your order should arrive in 10–12 business days.",
    photo: "crochet-rose.webp", link: "/track-order", action: "Track your order", content: summary(order, origin, false),
  });
}

export function renderAdminOrderHtml(order: Order) {
  const origin = siteOrigin();
  return mailLayout({
    origin, admin: true, preview: "New paid order " + order.order_number,
    label: "Payment received", title: "New order &middot; " + money(order.total),
    intro: order.customer_name + " · Order status: " + order.order_status,
    link: "/admin/orders", action: "Manage orders", content: summary(order, origin, true),
  });
}
