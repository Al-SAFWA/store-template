// @ts-check
/** Seed demo catalog helpers — hidden on remote (Supabase) so shoppers never see the filler products.
    A product is a seed demo when its vendor starts with "Demo" or its handle is in the known demo list. */

const SEED_HANDLES = new Set([
  "smartphone-pro-128",
  "smartphone-lite-64",
  "smartphone-max-256",
  "smartphone-mini-128",
  "android-flagship-256",
  "android-fold",
  "android-note",
  "android-budget",
  "laptop-business-14",
  "laptop-ultrabook-13",
  "laptop-student-15",
  "laptop-creator-16",
  "tablet-10",
  "smartwatch-s",
  "wireless-earbuds",
  "headphones-anc",
  "fast-charger-65w",
  "power-bank-20000",
  "game-controller",
  "clear-case",
  "screen-protector",
  "demo-phone-plus",
  "demo-laptop-office",
  "demo-earbuds-pro",
  "demo-watch-sport",
  "demo-tablet-pro",
  "demo-offer-1",
  "demo-offer-2",
  "demo-offer-3",
  "demo-offer-4",
  "demo-offer-5",
  "demo-phone-1",
  "demo-phone-2",
  "demo-phone-3",
  "demo-phone-4",
  "demo-phone-5",
  "demo-android-1",
  "demo-android-2",
  "demo-android-3",
  "demo-android-4",
  "demo-android-5",
  "demo-creator-1",
  "demo-creator-2",
  "demo-creator-3",
  "demo-creator-4",
  "demo-creator-5",
  "demo-laptop-1",
  "demo-laptop-2",
  "demo-laptop-3",
  "demo-laptop-4",
  "demo-laptop-5",
  "demo-tablet-1",
  "demo-audio-1"
]);

/** @param {any} product */
export function isSeedDemo(product) {
  if (!product || typeof product !== "object") return false;
  const handle = String(product.handle || "");
  const vendor = String(product.vendor || product.brand || "");
  if (/^Demo\s+/i.test(vendor)) return true;
  if (/^demo[-_]/i.test(handle)) return true;
  if (SEED_HANDLES.has(handle)) return true;
  return false;
}

/**
 * On a remote/Supabase store, unlist every seed demo product so shoppers and the Test panel no longer see it.
 * Mutates the products in place (sets `active = false`).
 * @param {any} products
 * @param {any} isRemote
 */
export function concealSeedDemos(products, isRemote) {
  if (!isRemote) return;
  if (!Array.isArray(products)) return;
  for (const product of products) {
    if (isSeedDemo(product)) product.active = false;
  }
}
