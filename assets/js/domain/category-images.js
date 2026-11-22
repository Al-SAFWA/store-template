// @ts-check
/** Real photos for category cards (home strip + dashboard). */

export const CATEGORY_PHOTOS = {
  "special-offers": "assets/img/cats/offers.jpg",
  anniversary: "assets/img/cats/offers.jpg",
  phones: "assets/img/cats/phones.jpg",
  "refurbished-iphones": "assets/img/cats/phones.jpg",
  android: "assets/img/cats/android.jpg",
  "used-samsung": "assets/img/cats/android.jpg",
  laptops: "assets/img/cats/laptops.jpg",
  "laptops-used-refurbished": "assets/img/cats/laptops.jpg",
  macbooks: "assets/img/cats/macbooks.jpg",
  "refurbished-macbooks": "assets/img/cats/macbooks.jpg",
  tablets: "assets/img/cats/tablets.jpg",
  ipads: "assets/img/cats/tablets.jpg",
  watches: "assets/img/cats/watches.jpg",
  "apple-watches": "assets/img/cats/watches.jpg",
  audio: "assets/img/cats/audio.jpg",
  chargers: "assets/img/cats/chargers.jpg",
  "chargers-power-banks-cables": "assets/img/cats/chargers.jpg",
  gaming: "assets/img/cats/gaming.jpg",
  accessories: "assets/img/cats/accessories.jpg",
  "cases-screen-protectors": "assets/img/cats/accessories.jpg"
};

/** Drop empty, banned-CDN, and the old abstract SVG placeholders. */
export function pickCategoryImage(...urls) {
  for (const url of urls) {
    const value = String(url || "").trim();
    if (!value) continue;
    if (/cdn\.shopify|restore\.mr/i.test(value)) continue;
    if (/assets\/(img\/category-|products\/)[a-z0-9._-]+\.svg$/i.test(value)) continue;
    return value;
  }
  return "";
}

/** @param {string} handle */
export function categoryPhoto(handle) {
  return CATEGORY_PHOTOS[handle] || "";
}
