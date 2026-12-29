import test from "node:test";
import assert from "node:assert/strict";
import { renderCustomerOrderHtml, renderAdminOrderHtml } from "../lib/email/templates.ts";

const order = {
  order_number: "DEMO-1", created_at: "2026-12-28T20:00:00Z", customer_name: "Mira & Co",
  house_flat: "<script>", order_status: "processing", subtotal: 1200, discount_amount: 100, total: 1150,
  items: [{ quantity: 2, product: { name: "Rose & Pearl", image_url: "/images/potli.webp", price: 600 } }],
};

test("receipt shows line totals and keeps management links private", () => {
  const customer = renderCustomerOrderHtml(order);
  const admin = renderAdminOrderHtml(order);
  for (const html of [customer, admin]) {
    for (const detail of ["DEMO-1", "Rose &amp; Pearl", "Qty 2", "₹1,200", "₹100", "₹50", "₹1,150", "29 Dec", "/images/potli.webp", "&lt;script&gt;"]) {
      assert.ok(html.includes(detail), detail);
    }
    assert.doesNotMatch(html, /<script>|undefined|null/);
  }
  assert.match(customer, /\/track-order/);
  assert.doesNotMatch(customer, /\/admin/);
  assert.match(admin, /\/admin\/orders/);
  assert.match(admin, /processing/);
});

test("untrusted image URLs are omitted without hiding the item", () => {
  const items = [{ quantity: 1, product: { image_url: "https://external.invalid/pixel", name: "Bag", price: 12 } }];
  const html = renderCustomerOrderHtml({ ...order, items });
  assert.doesNotMatch(html, /external.invalid/);
  assert.match(html, /Bag/);
});
