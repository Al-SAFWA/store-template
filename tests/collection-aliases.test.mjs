import test from "node:test";
import assert from "node:assert/strict";
import { COLLECTION_ALIASES, resolveCollectionHandle } from "../assets/js/domain/collection-aliases.js";

test("resolveCollectionHandle: maps legacy Restore slugs onto the demo catalog", () => {
  assert.equal(resolveCollectionHandle("restore-anniversary"), "special-offers");
  assert.equal(resolveCollectionHandle("refurbished-iphones"), "phones");
  assert.equal(resolveCollectionHandle("used-samsung"), "android");
  assert.equal(resolveCollectionHandle("ipads"), "tablets");
  assert.equal(resolveCollectionHandle("apple-watches"), "watches");
  assert.equal(resolveCollectionHandle("chargers-power-banks-cables"), "chargers");
  assert.equal(resolveCollectionHandle("cases-screen-protectors"), "accessories");
});

test("resolveCollectionHandle: keeps real handles, all, and empty", () => {
  assert.equal(resolveCollectionHandle("phones"), "phones");
  assert.equal(resolveCollectionHandle("all"), "all");
  assert.equal(resolveCollectionHandle(""), "all");
  assert.equal(resolveCollectionHandle("  special-offers  "), "special-offers");
});

test("every alias target is a distinct catalog handle, not another alias", () => {
  for (const [from, to] of Object.entries(COLLECTION_ALIASES)) {
    assert.equal(COLLECTION_ALIASES[to], undefined, `${from} → ${to} must not chain`);
  }
});
