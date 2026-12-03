// @ts-check
/** Hero slide background presets — extracted from 10b-hero-editor.js so default state and hydration can share them.
    Each preset keeps an `id`, CSS `bg`, `dark` text flag, and bilingual labels. */

export const HERO_PRESETS = [
  {
    id: "night",
    bg: "linear-gradient(135deg,#160f3d 0%,#261553 35%,#361c75 55%,#6d28d9 100%)",
    dark: true,
    ar: "ليلي",
    fr: "Nuit"
  },
  {
    id: "blue",
    bg: "linear-gradient(135deg,#1e3a8a 0%,#2563eb 55%,#60a5fa 130%)",
    dark: true,
    ar: "أزرق",
    fr: "Bleu"
  },
  {
    id: "sky",
    bg: "linear-gradient(135deg,#eef3ff 0%,#d9e5ff 45%,#f7c7ff 120%)",
    dark: false,
    ar: "سماوي",
    fr: "Ciel"
  },
  { id: "sea", bg: "linear-gradient(135deg,#0b6fb8 0%,#00a651 100%)", dark: true, ar: "بحري", fr: "Mer" },
  { id: "black", bg: "linear-gradient(135deg,#111 0%,#444 100%)", dark: true, ar: "أسود", fr: "Noir" },
  { id: "white", bg: "linear-gradient(135deg,#ffffff 0%,#ececec 100%)", dark: false, ar: "أبيض", fr: "Blanc" },
  {
    id: "violet",
    bg: "linear-gradient(145deg,#4c1d95 0%,#7c3aed 50%,#f0abfc 120%)",
    dark: true,
    ar: "بنفسجي",
    fr: "Violet"
  }
];

const norm = (value) =>
  String(value || "")
    .replace(/\s+/g, "")
    .toLowerCase();

/** Find the preset whose `bg` exactly matches (ignoring whitespace/case). */
export function heroPresetFor(bg) {
  return HERO_PRESETS.find((preset) => norm(preset.bg) === norm(bg)) || null;
}

/** @param {any} slide  */
export function normalizeHeroSlide(slide) {
  if (!slide || typeof slide !== "object") return {};
  const preset = heroPresetFor(slide.bg);
  if (preset) return { bg: preset.bg, dark: preset.dark };
  // Custom gradient — keep bg as-is, ensure `dark` is a boolean (default to dark text).
  if (typeof slide.dark === "boolean") return { dark: slide.dark };
  return { dark: true };
}

/** Normalize every hero slide: re-attach `dark` for known presets, keep custom bgs. */
export function normalizeHeroSlides(slides) {
  if (!Array.isArray(slides)) return [];
  return slides.map((slide) => {
    if (!slide || typeof slide !== "object") return slide;
    const patch = normalizeHeroSlide(slide);
    return { ...slide, ...patch };
  });
}
