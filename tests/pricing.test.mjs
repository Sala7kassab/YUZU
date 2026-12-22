import test from "node:test";
import assert from "node:assert/strict";
import { computeTotalsSafe } from "../src/lib/pricing.ts";

const product = { id: "new", price: 400, stock: 3, sizes: ["S", "M"] };
const line = { id: "new", qty: 2, size: "S" };
test("validate size against the current catalog", () => {
  for (const size of [undefined, "XL"]) {
    assert.equal(computeTotalsSafe([{ ...line, size }], [product]).error, "invalid_line");
  }
});
test("one-size products work without a selector", () => {
  assert.ok(computeTotalsSafe([{id: "new", qty: 1}], [{ ...product, sizes: [] }]).ok);
});
test("different sizes share stock and keep separate lines", () => {
  const {totals} = computeTotalsSafe([line, {...line, size: "M"}], [product]);
  assert.deepEqual(totals.lines.map(l => l.size), ["S", "M"]);
  assert.ok(totals.lines.every(l => !l.available));
});
test("same size merges and prices come from catalog", () => {
  const {totals} = computeTotalsSafe([line, {...line, price: 1, qty: 1}], [product]);
  assert.equal(totals.lines.length, 1);
  assert.ok(totals.lines[0].available);
  assert.equal(totals.subtotal, 1200);
});
test("removed products are rejected", () => {
  assert.equal(computeTotalsSafe([line], []).error, "unknown_product");
});
test("stock from another size cannot fulfill this line", () => {
  const {totals} = computeTotalsSafe([line, {...line, size: "M"}],
    [{...product, sizeStock: {S: 1, M: 2}}]);
  assert.deepEqual(totals.lines.map(l => l.available), [false, true]);
});
