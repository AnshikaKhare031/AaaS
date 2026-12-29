import test from "node:test";
import assert from "node:assert/strict";
import { renderNotice, validMailbox } from "../lib/email/lifecycle.ts";

const site = "https://example.com";
const order = { id: "1", order_number: "TEST-123", recipient: "user@example.com" };
for (const kind of ["welcome", "shipped", "delivered", "cancelled", "refunded"]) {
  test(kind + " has matching HTML and text", () => {
    const { html, subject, text } = renderNotice({ ...order, kind }, site);
    assert.ok(text.includes(subject));
    assert.ok(html.includes(subject));
    assert.equal(subject.includes(order.order_number), kind !== "welcome");
    assert.ok(html.includes(site + (kind === "welcome" ? "/products" : kind === "shipped" ? "/track-order" : "/contact")));
    assert.doesNotMatch(html, /undefined|null|localhost/);
    if (kind === "cancelled") assert.doesNotMatch(text, /refund has been processed/i);
    if (kind === "refunded") assert.doesNotMatch(text, /full refund|credited/i);
  });
}
test("tracking details are optional and escaped", () => {
  const job = { ...order, kind: "shipped", tracking_number: "<img>", carrier_name: "A&B" };
  const { html } = renderNotice(job, site);
  assert.match(html, /A&amp;B/);
  assert.match(html, /&lt;img&gt;/);
  assert.doesNotMatch(html, /<img>/);
  assert.doesNotMatch(renderNotice({ ...order, kind: "shipped" }, site).text, /Tracking number/);
});
test("rejects unsafe headers, multiple recipients and invalid origins", () => {
  const job = { ...order, kind: "refunded" };
  assert.throws(() => renderNotice({ ...job, order_number: "x\r\nCc: a" }, site));
  assert.throws(() => renderNotice(job, "http://localhost:3000"));
  assert.throws(() => renderNotice(job, site + "/redirect"));
  assert.ok(validMailbox(order.recipient));
  assert.ok(!validMailbox("a@example.com,b@example.com"));
  assert.ok(!validMailbox("a@example.com\r\nBcc: b@example.com"));
});
