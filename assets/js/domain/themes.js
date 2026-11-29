// @ts-check
/* Storefront palettes. Used by the shop, the dashboard picker, and tests. */

export const DEFAULT_THEME_ID = "hamas-violet";
export const CUSTOM_THEME_ID = "custom";
export const THEME_CACHE_KEY = "restore_store_theme_vars_v1";
export const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const WHITE = "#FFFFFF";
const DARK_INK = "#1C1917";
const LIGHT_TEXT = "#0F172A";
const LIGHT_SUB = "#475569";
const INPUT_BG = WHITE;
const INPUT_TEXT = "#1E1B4B";

/** @typedef {{ id: string, name: string, mode: "dark" | "light", bg1: string, bg2: string, bg3: string, accent: string, onAccent: string, highlight: string }} StoreTheme */
/** @typedef {{ mode: "dark" | "light", bg1: string, bg3: string, accent: string, highlight: string }} CustomTheme */

/** Hamas-violet onAccent is #1C1917 (white on #F85830 is 3.27:1). */
export const THEMES = /** @type {StoreTheme[]} */ ([
  {
    id: "hamas-violet",
    name: "بنفسجي حماس",
    mode: "dark",
    bg1: "#6848D8",
    bg2: "#5840C0",
    bg3: "#3B2A8C",
    accent: "#F85830",
    onAccent: DARK_INK,
    highlight: "#FACC15"
  },
  {
    id: "royal-purple",
    name: "بنفسجي ملكي",
    mode: "dark",
    bg1: "#6D44B8",
    bg2: "#4F2F94",
    bg3: "#3B2073",
    accent: "#FACC15",
    onAccent: "#1E1B4B",
    highlight: "#FDBA74"
  },
  {
    id: "ocean-blue",
    name: "أزرق المحيط",
    mode: "dark",
    bg1: "#1D4ED8",
    bg2: "#1E40AF",
    bg3: "#172554",
    accent: "#F97316",
    onAccent: DARK_INK,
    highlight: "#FACC15"
  },
  {
    id: "midnight",
    name: "منتصف الليل",
    mode: "dark",
    bg1: "#1E293B",
    bg2: "#0F172A",
    bg3: "#020617",
    accent: "#38BDF8",
    onAccent: "#082F49",
    highlight: "#FACC15"
  },
  {
    id: "emerald",
    name: "زمردي",
    mode: "dark",
    bg1: "#047857",
    bg2: "#065F46",
    bg3: "#064E3B",
    accent: "#FACC15",
    onAccent: DARK_INK,
    highlight: "#FDE68A"
  },
  {
    id: "sunset",
    name: "غروب",
    mode: "dark",
    bg1: "#C2410C",
    bg2: "#BE185D",
    bg3: "#5B21B6",
    accent: "#FACC15",
    onAccent: DARK_INK,
    highlight: "#FDE047"
  },
  {
    id: "rose",
    name: "وردي",
    mode: "dark",
    bg1: "#DB2777",
    bg2: "#BE185D",
    bg3: "#831843",
    accent: "#FACC15",
    onAccent: DARK_INK,
    highlight: "#FBCFE8"
  },
  {
    id: "charcoal-gold",
    name: "فحمي وذهبي",
    mode: "dark",
    bg1: "#2B2B2B",
    bg2: "#1E1E1E",
    bg3: "#0A0A0A",
    accent: "#FACC15",
    onAccent: DARK_INK,
    highlight: "#FDE68A"
  },
  {
    id: "classic-light",
    name: "أبيض كلاسيكي",
    mode: "light",
    bg1: WHITE,
    bg2: "#F8FAFC",
    bg3: "#F1F5F9",
    accent: "#2563EB",
    onAccent: WHITE,
    highlight: "#C2410C"
  },
  {
    id: "soft-violet",
    name: "بنفسجي فاتح",
    mode: "light",
    bg1: "#F5F3FF",
    bg2: "#EDE9FE",
    bg3: "#DDD6FE",
    accent: "#6848D8",
    onAccent: WHITE,
    highlight: "#C2410C"
  }
]);

const BY_ID = Object.fromEntries(THEMES.map((theme) => [theme.id, theme]));

export function isHex(value) {
  return typeof value === "string" && HEX_RE.test(value);
}

export function isMode(value) {
  return value === "dark" || value === "light";
}

export function themeById(id) {
  return BY_ID[id] || BY_ID[DEFAULT_THEME_ID];
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const to = (n) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

function lin(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
  if (!isHex(a) || !isHex(b)) return 0;
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function mixHex(a, b, t = 0.5) {
  if (!isHex(a) || !isHex(b)) return THEMES[0].bg2;
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  return rgbToHex(pa[0] * (1 - t) + pb[0] * t, pa[1] * (1 - t) + pb[1] * t, pa[2] * (1 - t) + pb[2] * t);
}

export function pickOnAccent(accent) {
  const white = contrastRatio(WHITE, accent);
  const dark = contrastRatio(DARK_INK, accent);
  return dark >= white ? DARK_INK : WHITE;
}

function clampCustom(raw) {
  if (!raw || typeof raw !== "object") return null;
  const mode = isMode(raw.mode) ? raw.mode : "";
  const bg1 = isHex(raw.bg1) ? raw.bg1.toUpperCase() : "";
  const bg3 = isHex(raw.bg3) ? raw.bg3.toUpperCase() : "";
  const accent = isHex(raw.accent) ? raw.accent.toUpperCase() : "";
  const highlight = isHex(raw.highlight) ? raw.highlight.toUpperCase() : "";
  if (!mode || !bg1 || !bg3 || !accent || !highlight) return null;
  return { mode, bg1, bg3, accent, highlight };
}

/** @returns {StoreTheme} */
export function resolveTheme(id, custom) {
  if (id === CUSTOM_THEME_ID) {
    const safe = clampCustom(custom);
    if (!safe) return themeById(DEFAULT_THEME_ID);
    const bg2 = mixHex(safe.bg1, safe.bg3, 0.5);
    return {
      id: CUSTOM_THEME_ID,
      name: "ثيم مخصص",
      mode: safe.mode,
      bg1: safe.bg1,
      bg2,
      bg3: safe.bg3,
      accent: safe.accent,
      onAccent: pickOnAccent(safe.accent),
      highlight: safe.highlight
    };
  }
  return themeById(id || DEFAULT_THEME_ID);
}

/** Visitor night/day overlay. Store palettes keep their accent; backgrounds follow the shopper toggle. */
export function applyVisitorMode(theme, mode) {
  const visitor = mode === "light" ? "light" : "dark";
  if (!theme || visitor === theme.mode) return theme;
  if (visitor === "light") {
    return {
      ...theme,
      mode: "light",
      bg1: mixHex(theme.bg1, "#F8FAFC", 0.84),
      bg2: mixHex(theme.bg2, "#F1F5F9", 0.86),
      bg3: mixHex(theme.bg3, "#E2E8F0", 0.8)
    };
  }
  return {
    ...theme,
    mode: "dark",
    bg1: mixHex(theme.bg1, "#0F172A", 0.58),
    bg2: mixHex(theme.bg2, "#020617", 0.62),
    bg3: mixHex(theme.bg3, "#020617", 0.72)
  };
}

export function textOn(theme) {
  return theme.mode === "dark" ? WHITE : LIGHT_TEXT;
}

export function themeIssues(theme) {
  const text = textOn(theme);
  const textFail = ["bg1", "bg2", "bg3"].filter((key) => contrastRatio(text, theme[key]) < 4.5);
  return {
    textFail,
    textOk: textFail.length === 0,
    buttonOk: contrastRatio(theme.onAccent, theme.accent) >= 4.5,
    highlightOk: contrastRatio(theme.highlight, theme.bg2) >= 3,
    textMsg: "الخلفية فاتحة/غامقة جداً لهذا الوضع، النص لن يكون مقروءاً",
    buttonMsg: "نص الزر غير مقروء على لون الأزرار. فتّح أو غمّق لون الأزرار.",
    highlightMsg: "لون التمييز ضعيف على الخلفية."
  };
}

function shiftHex(hex, towardWhite, step) {
  const [r, g, b] = hexToRgb(hex);
  const t = towardWhite ? step : -step;
  return rgbToHex(r + 255 * t, g + 255 * t, b + 255 * t);
}

function fixAgainst(bg, fg, min, preferLightenBg) {
  let nextBg = bg;
  let nextFg = fg;
  for (let i = 0; i < 28; i += 1) {
    if (contrastRatio(nextFg, nextBg) >= min) return { bg: nextBg, fg: nextFg };
    nextBg = shiftHex(nextBg, preferLightenBg, 0.04);
  }
  for (let i = 0; i < 28; i += 1) {
    if (contrastRatio(nextFg, nextBg) >= min) return { bg: nextBg, fg: nextFg };
    nextFg = shiftHex(nextFg, !preferLightenBg, 0.04);
  }
  return { bg: nextBg, fg: nextFg };
}

export function autoFixCustom(custom) {
  const theme = resolveTheme(CUSTOM_THEME_ID, custom);
  const text = textOn(theme);
  const lightenBg = theme.mode === "light";
  let bg1 = theme.bg1;
  let bg3 = theme.bg3;
  let accent = theme.accent;
  let highlight = theme.highlight;
  const a = fixAgainst(bg1, text, 4.5, lightenBg);
  bg1 = a.bg;
  const c = fixAgainst(bg3, text, 4.5, lightenBg);
  bg3 = c.bg;
  const bg2 = mixHex(bg1, bg3, 0.5);
  const mid = fixAgainst(bg2, text, 4.5, lightenBg);
  if (contrastRatio(text, mid.bg) > contrastRatio(text, bg2)) {
    const lifted = mid.bg;
    bg1 = mixHex(bg1, lifted, 0.5);
    bg3 = mixHex(bg3, lifted, 0.5);
  }
  let onAccent = pickOnAccent(accent);
  if (contrastRatio(onAccent, accent) < 4.5) {
    const fixed = fixAgainst(accent, onAccent, 4.5, relativeLuminance(accent) < 0.5);
    accent = fixed.bg;
    onAccent = pickOnAccent(accent);
  }
  if (contrastRatio(highlight, mixHex(bg1, bg3, 0.5)) < 3) {
    const fixed = fixAgainst(mixHex(bg1, bg3, 0.5), highlight, 3, false);
    highlight = fixed.fg;
  }
  const changed = [];
  if (bg1 !== theme.bg1) changed.push("bg1");
  if (bg3 !== theme.bg3) changed.push("bg3");
  if (accent !== theme.accent) changed.push("accent");
  if (highlight !== theme.highlight) changed.push("highlight");
  return { mode: theme.mode, bg1, bg3, accent, highlight, changed };
}

function derivedVars(theme) {
  const dark = theme.mode === "dark";
  return {
    "--bg-1": theme.bg1,
    "--bg-2": theme.bg2,
    "--bg-3": theme.bg3,
    "--accent": theme.accent,
    "--on-accent": theme.onAccent,
    "--highlight": theme.highlight,
    "--text-main": dark ? WHITE : LIGHT_TEXT,
    "--text-sub": dark ? "rgba(255,255,255,0.85)" : LIGHT_SUB,
    "--card-bg": dark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.85)",
    "--card-border": dark ? "rgba(255,255,255,0.22)" : "rgba(15,23,42,0.10)",
    "--input-bg": INPUT_BG,
    "--input-text": INPUT_TEXT,
    "--media-bg": dark ? "rgba(20,12,60,0.35)" : "rgba(15,23,42,0.06)"
  };
}

export function themeVars(theme) {
  return derivedVars(theme);
}

export function swatchVars(theme) {
  return `bg:${theme.bg1};fg:${theme.bg3};accent:${theme.accent};bar:${theme.highlight};on:${theme.onAccent}`;
}
