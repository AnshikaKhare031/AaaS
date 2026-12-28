import { catalogWarnings, reviewCart } from "../lib/catalog-review.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { parseInquiry, createLimiter } from "../lib/contact-request.ts";
import { offerAvailability } from "../lib/inventory.ts";
import { previousStage } from "../lib/orders/fulfillment.ts";
import { sendWithRetry } from "../lib/email/retry.ts";

test("contact accepts a trimmed enquiry and rejects malformed fields", () => {
  const input = { name: " Mia ", email: "mia@example.com", message: "Hello" };
  assert.equal(parseInquiry(input).name, "Mia");
  for (const extra of [
    { name: "  " }, { name: 4 }, { email: "x" }, { website: "bot" },
    { subject: "a\nb" }, { email: "a@x.in,b@x.in" }, { message: "a".repeat(4001) },
  ]) assert.equal(parseInquiry({ ...input, ...extra }), null);
});

test("burst control isolates clients and releases a window", () => {
  const allow = createLimiter(1, 100);
  assert.ok(allow("A", 1));
  assert.ok(!allow("A", 100));
  assert.ok(allow("B", 100));
  assert.ok(allow("A", 101));
});

test("ten-digit WhatsApp numbers include India and Instagram can be configured", async () => {
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = "98765 43210";
  process.env.NEXT_PUBLIC_INSTAGRAM_USERNAME = "@studio_name";
  const { getWhatsAppLink, getInstagramUrl } = await import("../lib/contact.ts");
  assert.equal(getWhatsAppLink("A & B"), "https://wa.me/919876543210?text=A%20%26%20B");
  assert.equal(getInstagramUrl(), "https://instagram.com/studio_name");
});

test("canonical links use the configured origin", async () => {
  process.env.NEXT_PUBLIC_SITE_URL = "https://example.com/";
  const { siteConfig, getCanonicalUrl } = await import("../lib/seo.ts");
  assert.equal(siteConfig.author.url, "https://example.com");
  assert.equal(getCanonicalUrl("/contact/"), "https://example.com/contact");
});

test("stock declarations require configuration and support mixed listings", () => {
  assert.equal(offerAvailability("a", ""), undefined);
  assert.equal(offerAvailability("a", "mixed", ""), undefined);
  assert.equal(offerAvailability("a", "mixed", "c, a"), "https://schema.org/MadeToOrder");
  assert.equal(offerAvailability("a", "mixed", "c"), "https://schema.org/InStock");
  assert.equal(offerAvailability("a", "made_to_order"), "https://schema.org/MadeToOrder");
  assert.equal(offerAvailability("a", "ready_stock"), "https://schema.org/InStock");
});

test("fulfillment updates require exactly the preceding stage", () => {
  assert.equal(previousStage("pending"), undefined);
  assert.equal(previousStage("processing"), "pending");
  assert.equal(previousStage("shipped"), "processing");
  assert.equal(previousStage("delivered"), "shipped");
  assert.equal(previousStage("unknown"), undefined);
});

test("transient mail errors retry, permanent failures stop", async () => {
  const skip = async () => {};
  let attempts = 0;
  assert.ok(await sendWithRetry(async () => {
    attempts++;
    if (attempts === 1) throw Error("offline");
    if (attempts === 2) return { error: { statusCode: 429 } };
    return { data: { id: "ok" } };
  }, skip));
  assert.equal(attempts, 3);
  for (const [statusCode, expected] of [[400, 1], [503, 3]]) {
    attempts = 0;
    assert.equal(await sendWithRetry(async () => {
      attempts++;
      return { error: { statusCode } };
    }, skip), false);
    assert.equal(attempts, expected);
  }
});

test("current prices replace stale bag prices without changing quantities or originals", () => {
  const old = { id: "1", name: "Bag", price: 100 };
  const items = [{ product: old, quantity: 3 }];
  const result = reviewCart(items, [{ ...old, price: 130 }]);
  assert.deepEqual(result.changed, ["Bag"]);
  assert.equal(result.items[0].quantity, 3);
  assert.equal(result.items[0].product.price, 130);
  assert.equal(items[0].product.price, 100);
  assert.deepEqual(reviewCart(result.items, [result.items[0].product]).changed, []);
});

test("unavailable or invalid listings stay in the cart for the customer to review", () => {
  const lines = ["a","b","c"].map(id => ({ product: { id, name: id, price: 1 }, quantity: 1 }));
  const result = reviewCart(lines, [
    { ...lines[0].product, is_active: false },
    { ...lines[1].product, price: 0 },
  ]);
  assert.deepEqual(result.unavailable, ["a","b","c"]);
  assert.deepEqual(result.items, lines);
  assert.deepEqual(reviewCart(lines, lines.map(line => line.product)).unavailable, []);
});

test("catalog warnings flag duplicate names and potentially misplaced clips", () => {
  const alerts = catalogWarnings([
    { id: "a", name: "Bow Clip", category: "Handbags" },
    { id: "b", name: "bow clip ", category: "Accessories" },
    { id: "c", name: "Sling Bag", category: "Handbags" },
  ]);
  assert.match(alerts.get("a"), /Check category/);
  assert.match(alerts.get("b"), /Duplicate/);
  assert.equal(alerts.has("c"), false);
});

test("temporary hosting URLs are excluded from indexing", async () => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
  process.env.VERCEL_URL = "store-test.vercel.app";
  const { siteConfig } = await import("../lib/seo.ts?preview");
  assert.equal(siteConfig.url, "https://store-test.vercel.app");
  assert.equal(siteConfig.indexable, false);
});
