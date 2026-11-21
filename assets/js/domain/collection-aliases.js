// @ts-check
/* Legacy storefront handles (Restore-branded slugs) → the demo catalog handles in data.js.
   Kept so old bookmarks, published nav, and home sections still resolve to a real collection. */

export const COLLECTION_ALIASES = {
  "restore-anniversary": "special-offers",
  anniversary: "special-offers",
  "refurbished-iphones": "phones",
  "used-samsung": "android",
  "laptops-used-refurbished": "laptops",
  "refurbished-macbooks": "macbooks",
  ipads: "tablets",
  "apple-watches": "watches",
  "chargers-power-banks-cables": "chargers",
  "cases-screen-protectors": "accessories"
};

/** Canonical collection handle, or "all". Empty / unknown values pass through. */
export function resolveCollectionHandle(handle) {
  const raw = String(handle || "").trim();
  if (!raw) return "all";
  if (raw === "all") return "all";
  return COLLECTION_ALIASES[raw] || raw;
}
