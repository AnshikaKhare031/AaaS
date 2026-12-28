import { test } from "node:test";
import assert from "node:assert/strict";
import { parseOrderItems } from "../lib/utils/validation.ts";

const id = "fa42fda5-cf00-4a90-af33-2406b205f6d5";
const item = (quantity, key = id) => ({ product: { id: key, price: 1 }, quantity });

test("only IDs and quantities survive checkout validation", () => {
  assert.deepEqual(parseOrderItems([item(1), item(98, id.toUpperCase())]), [
    { productId: id, quantity: 99 },
  ]);
});

test("reject invalid quantities and duplicate lines over the limit", () => {
  for (const value of [0, -1, 1.2, 100, "1", true, null, [1], NaN, Infinity]) {
    assert.equal(parseOrderItems([item(value)]), null);
  }
  assert.equal(parseOrderItems([item(99), item(1)]), null);
});

test("reject the whole cart when any line is malformed", () => {
  for (const cart of [null, [], {}, [item(1), null], [item(2, "missing")], [{}]]) {
    assert.equal(parseOrderItems(cart), null);
  }
});
