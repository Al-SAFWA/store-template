// @ts-check
/** Read-only catalog/settings inspection for the dashboard Test button.
   Classifies findings as pass / lie (looks ready, shopper would bounce) / fail. */

import { validateCoupon, validateProduct } from "./catalog-mappers.js";
import { computeTotals, couponDiscount } from "./pricing.js";
import { socialFromChannels, whatsappDigits } from "./channels.js";
import { paymentIcon } from "./payments.js";
import { displayImage, isBrokenProductImage } from "./category-images.js";
import { resolveTheme, themeIssues } from "./themes.js";
import { productInCollection } from "./collection-aliases.js";

/**
 * @typedef {{ status: "pass"|"lie"|"fail", id: string, ar: string, fr: string, detail?: string }} Finding
 */

function productStock(product) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if (!variants.length) return Math.max(0, Number(product?.stock || 0));
  const stocks = variants.map((row) => row?.stock).filter((value) => value != null);
  if (!stocks.length) return Math.max(0, Number(product?.stock || 0));
  return stocks.reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
}

function listed(product, settings) {
  if (!product || product.active === false || product.available === false) return false;
  if (settings?.autoHideOutOfStock !== false && productStock(product) <= 0) return false;
  return true;
}

function isSeedDemo(product) {
  const vendor = String(product?.vendor || product?.brand || "").trim();
  if (/^demo\b/i.test(vendor)) return true;
  return /^(android-flagship-256|smartphone-pro-128|smartphone-lite-64)$/.test(String(product?.handle || ""));
}

/** First-party script errors only. Extension executors (200.js) and chrome-extension:// are noise. */
export function isStoreError(row) {
  const src = String(row?.source || "");
  if (/^(chrome|moz|safari|edge)-extension:/i.test(src)) return false;
  const file = src.split(":")[0].split("/").pop();
  if (!file || /^\d+\.js$/i.test(file)) return false;
  return /\.js$/i.test(file);
}

function titleOf(product) {
  const title = product?.title;
  if (title && typeof title === "object") return String(title.ar || title.fr || product.handle || "");
  return String(title || product?.handle || "");
}

function add(findings, status, id, ar, fr, detail = "") {
  findings.push({ status, id, ar, fr, detail: String(detail || "") });
}

function scanProduct(product, seen, settings) {
  const handle = String(product?.handle || "");
  const errors = validateProduct(product);
  const dup = Boolean(handle && seen.has(handle));
  if (handle) seen.add(handle);
  const on = listed(product, settings);
  return {
    handle,
    errors,
    dup,
    ghost: on && productStock(product) <= 0,
    noImage: on && isBrokenProductImage(displayImage(product)),
    sellable: on && productStock(product) > 0,
    label: titleOf(product) || handle
  };
}

function inspectProducts(state, findings) {
  const products = Array.isArray(state.products) ? state.products : [];
  if (!products.length) {
    add(findings, "fail", "products", "لا توجد منتجات في الكتالوج", "Aucun produit dans le catalogue");
    return [];
  }
  add(
    findings,
    "pass",
    "products",
    `الكتالوج فيه ${products.length} منتج`,
    `Catalogue : ${products.length} produits`,
    String(products.length)
  );
  const seen = new Set();
  const scanned = products.map((product) => scanProduct(product, seen, state.settings));
  const bad = scanned.filter((row) => row.errors.length).map((row) => `${row.handle || "?"}:${row.errors.join(",")}`);
  const dup = scanned.filter((row) => row.dup).map((row) => row.handle);
  const ghost = scanned.filter((row) => row.ghost).map((row) => row.label);
  const noImage = scanned.filter((row) => row.noImage).map((row) => row.handle || row.label);
  const sellable = scanned.filter((row) => row.sellable);
  if (dup.length)
    add(findings, "fail", "dup-handles", "مقابض منتجات مكررة", "Handles produit en double", dup.slice(0, 8).join(", "));
  if (bad.length)
    add(
      findings,
      "fail",
      "invalid-products",
      "منتجات غير صالحة (مقبض/سعر/عنوان)",
      "Produits invalides (handle/prix/titre)",
      bad.slice(0, 8).join(" · ")
    );
  else add(findings, "pass", "valid-products", "بيانات المنتجات صالحة", "Données produit valides");
  if (!sellable.length)
    add(findings, "fail", "no-stock", "لا يوجد منتج قابل للبيع (المخزون 0)", "Aucun produit vendable (stock 0)");
  else add(findings, "pass", "sellable", `${sellable.length} منتج قابل للبيع`, `${sellable.length} produits vendables`);
  if (ghost.length && sellable.length) {
    add(
      findings,
      "lie",
      "sold-out-listed",
      "منتجات ظاهرة للبيع ومخزونها 0",
      "Produits affichés alors que le stock est 0",
      ghost.slice(0, 8).join(" · ")
    );
  }
  if (noImage.length) {
    add(
      findings,
      "lie",
      "dead-images",
      "منتجات بصور مكسورة أو من شبكة قديمة",
      "Images produit mortes ou CDN mort",
      noImage.slice(0, 8).join(", ")
    );
  } else {
    add(
      findings,
      "pass",
      "product-images",
      "روابط صور المنتجات ليست من شبكة ميتة",
      "URLs d’image produit hors CDN mort"
    );
  }
  return products;
}

function inspectCollections(state, products, findings) {
  const collections = (state.collections || []).filter((row) => row && row.visible !== false);
  if (!collections.length) {
    add(findings, "fail", "collections", "لا توجد فئات ظاهرة", "Aucune catégorie visible");
    return;
  }
  add(findings, "pass", "collections", `${collections.length} فئة ظاهرة`, `${collections.length} catégories visibles`);
  const empty = collections
    .map((collection) => collection.handle)
    .filter((handle) => handle && handle !== "all" && handle !== "special-offers")
    .filter(
      (handle) => !products.some((product) => listed(product, state.settings) && productInCollection(product, handle))
    );
  if (empty.length) {
    add(
      findings,
      "lie",
      "empty-collections",
      "فئات ظاهرة بلا منتجات",
      "Catégories visibles sans produits",
      empty.slice(0, 8).join(", ")
    );
  }
}

function inspectPayments(settings, findings) {
  const payments = (settings.payments || []).filter((row) => row && row.active !== false);
  if (!payments.length) {
    add(
      findings,
      "fail",
      "payments",
      "لا توجد وسيلة دفع مفعّلة — لا يمكن إتمام طلب",
      "Aucun paiement actif — commande impossible"
    );
    return [];
  }
  add(findings, "pass", "payments", `${payments.length} وسيلة دفع مفعّلة`, `${payments.length} paiements actifs`);
  const noIcon = payments.filter((row) => !paymentIcon(row)).map((row) => row.id || row.name || "?");
  if (noIcon.length)
    add(findings, "lie", "payment-icons", "دفع مفعّل بلا أيقونة", "Paiement actif sans icône", noIcon.join(", "));
  return payments;
}

function inspectWhatsapp(settings, findings) {
  const wa = whatsappDigits(settings);
  if (!wa) {
    add(
      findings,
      "lie",
      "whatsapp",
      "المتجر يبدو جاهزاً لكن رقم واتساب الطلب فارغ",
      "Boutique prête mais WhatsApp commande vide"
    );
    return;
  }
  if (wa.length < 11)
    add(findings, "fail", "whatsapp-format", "رقم واتساب الطلب غير مكتمل", "Numéro WhatsApp incomplet", wa);
  else add(findings, "pass", "whatsapp", "رقم واتساب الطلب موجود", "Numéro WhatsApp présent", wa);
}

function inspectCheckoutSetup(state, findings) {
  const settings = state.settings || {};
  const payments = inspectPayments(settings, findings);
  const cities = (settings.cities || []).filter((row) => row && row.active !== false);
  if (!cities.length)
    add(findings, "lie", "cities", "لا توجد مدينة توصيل مفعّلة — نموذج الطلب ناقص", "Aucune ville de livraison active");
  else add(findings, "pass", "cities", `${cities.length} مدينة توصيل`, `${cities.length} villes de livraison`);
  inspectWhatsapp(settings, findings);
  const product = (state.products || []).find((row) => listed(row, state.settings) && productStock(row) > 0);
  if (!product) return;
  const price = Math.max(0, Number(product.price || 0));
  const totals = computeTotals({
    subtotal: price,
    city: cities[0] || { fee: 0 },
    freeOver: Number(settings.freeShippingOver || 0),
    payment: payments[0] || null
  });
  if (!(totals.total >= 0) || totals.subtotal !== price) {
    add(
      findings,
      "fail",
      "totals",
      "حساب المجموع أعطى نتيجة خاطئة",
      "Le calcul du total est faux",
      JSON.stringify(totals)
    );
    return;
  }
  add(findings, "pass", "totals", "حساب السلة والمجموع يعمل", "Calcul panier / total OK", String(totals.total));
}

function couponProblems(coupon, now) {
  const errors = validateCoupon(coupon);
  const code = String(coupon?.code || "").toUpperCase();
  const expired = Boolean(coupon?.expiresAt && Date.parse(coupon.expiresAt) < now);
  const dead = couponDiscount(100000, coupon, now);
  const unusable = coupon?.active !== false && (expired || (dead.amount <= 0 && Number(coupon.minTotal || 0) > 100000));
  return { errors, code, unusable };
}

function inspectCoupons(state, findings) {
  const coupons = Array.isArray(state.settings?.coupons) ? state.settings.coupons : [];
  if (!coupons.length) {
    add(findings, "pass", "coupons-none", "لا كوبونات — هذا اختياري", "Pas de coupons (facultatif)");
    return;
  }
  const scanned = coupons.map((coupon) => couponProblems(coupon, Date.now()));
  const invalid = scanned.filter((row) => row.errors.length).map((row) => `${row.code || "?"}:${row.errors.join(",")}`);
  const stale = scanned.filter((row) => row.unusable).map((row) => row.code);
  if (invalid.length)
    add(
      findings,
      "fail",
      "coupon-invalid",
      "كوبونات بياناتها غير صالحة",
      "Coupons invalides",
      invalid.slice(0, 6).join(" · ")
    );
  if (stale.length) {
    add(
      findings,
      "lie",
      "coupon-stale",
      "كوبونات ظاهرة كنشطة لكنها منتهية أو لا تُطبَّق",
      "Coupons affichés actifs mais périmés / inapplicables",
      stale.join(", ")
    );
  } else if (!invalid.length) {
    add(findings, "pass", "coupons", `${coupons.length} كوبون ببيانات مقبولة`, `${coupons.length} coupons lisibles`);
  }
}

function inspectTheme(settings, extras, findings) {
  const theme = resolveTheme(settings.themeId, settings.customTheme);
  const issues = themeIssues(theme);
  if (!issues.buttonOk) add(findings, "fail", "theme-button", issues.buttonMsg, issues.buttonMsg, theme.id);
  else if (!issues.textOk)
    add(findings, "lie", "theme-text", issues.textMsg, issues.textMsg, issues.textFail.join(","));
  else add(findings, "pass", "theme", `الثيم ${theme.id} مقروء`, `Thème ${theme.id} lisible`, theme.id);
  if (extras.remote && extras.sessionMode === "local") {
    add(
      findings,
      "lie",
      "local-on-remote",
      "دخول محلي على متجر Supabase: يبدو أنك داخل لكن النشر والطلبات لا يعملان",
      "Compte local sur Supabase : connecté en apparence, publish/commandes bloqués"
    );
  }
  if (extras.remote) add(findings, "pass", "mode-remote", "البيانات من Supabase", "Données via Supabase");
  else add(findings, "pass", "mode-local", "وضع تجريبي محلي", "Mode démo local");
}

function inspectChrome(state, extras, findings) {
  const settings = state.settings || {};
  const slides = (settings.heroSlides || []).filter((row) => row && row.visible !== false);
  const missingHero = slides.filter((row) => !row.image).map((row) => row.id || row.alt || "?");
  if (slides.length && missingHero.length) {
    add(
      findings,
      "lie",
      "hero",
      "شرائح هيرو ظاهرة بلا صورة",
      "Slides hero visibles sans image",
      missingHero.join(", ")
    );
  } else if (slides.length) {
    add(findings, "pass", "hero", `${slides.length} شريحة هيرو`, `${slides.length} slides hero`);
  }
  const socials = socialFromChannels(settings);
  const hollow = (settings.social || []).filter(
    (row) => row && (row.platform || row.id) && !String(row.href || "").trim()
  );
  if (hollow.length) {
    add(
      findings,
      "lie",
      "social-empty",
      "روابط تواصل ظاهرة بلا عنوان",
      "Réseaux affichés sans URL",
      hollow.map((row) => row.platform || row.id).join(", ")
    );
  } else if (socials.length) {
    add(findings, "pass", "socials", `${socials.length} شبكة ظاهرة برابط`, `${socials.length} réseaux avec URL`);
  }
  inspectTheme(settings, extras, findings);
}

function inspectFakeData(state, extras, findings) {
  if (!extras.remote) return;
  const demo = (state.products || [])
    .filter((product) => listed(product, state.settings) && isSeedDemo(product))
    .map((product) => titleOf(product) || product.handle);
  if (!demo.length) return;
  add(
    findings,
    "lie",
    "fake-data",
    "متجر مربوط بقاعدة بيانات وما زال يعرض بيانات تجريبية",
    "Boutique distante encore en données démo",
    demo.slice(0, 8).join(" · ")
  );
}

function pushUrls(urls, values) {
  for (const value of values) {
    const url = String(value || "").trim();
    if (url && !url.startsWith("data:") && !url.startsWith("blob:") && !url.startsWith("javascript:")) urls.add(url);
  }
}

/** Asset URLs the live Test run should GET (relative paths and http). */
export function collectAssetUrls(state) {
  const urls = new Set();
  const settings = state.settings || {};
  pushUrls(urls, [settings.logo, settings.logoWhite, settings.favicon, settings.seo?.image]);
  for (const product of state.products || []) pushUrls(urls, [displayImage(product), ...(product.images || [])]);
  for (const collection of state.collections || []) pushUrls(urls, [collection.image]);
  for (const slide of settings.heroSlides || []) pushUrls(urls, [slide.image, slide.mobile]);
  for (const payment of settings.payments || []) pushUrls(urls, [paymentIcon(payment)]);
  return [...urls];
}

/** Inspect a cloned store state. Does not write, publish, or place orders. */
export function inspectState(state = {}, extras = {}) {
  const findings = /** @type {Finding[]} */ ([]);
  const products = inspectProducts(state, findings);
  inspectCollections(state, products, findings);
  inspectCheckoutSetup(state, findings);
  inspectCoupons(state, findings);
  inspectChrome(state, extras, findings);
  inspectFakeData(state, extras, findings);
  return findings;
}
