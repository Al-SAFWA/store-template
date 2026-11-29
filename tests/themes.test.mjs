import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CUSTOM_THEME_ID,
  DEFAULT_THEME_ID,
  THEMES,
  applyVisitorMode,
  autoFixCustom,
  contrastRatio,
  isHex,
  mixHex,
  pickOnAccent,
  resolveTheme,
  textOn,
  themeIssues
} from "../assets/js/domain/themes.js";

test("ten ready themes exist and default is Hamas violet", () => {
  assert.equal(THEMES.length, 10);
  assert.equal(THEMES[0].id, DEFAULT_THEME_ID);
  assert.equal(THEMES[0].name, "بنفسجي حماس");
});

test("invalid custom values fall back to Hamas violet", () => {
  const bad = resolveTheme(CUSTOM_THEME_ID, { mode: "neon", bg1: "red", bg3: "#fff", accent: "nope", highlight: 3 });
  assert.equal(bad.id, DEFAULT_THEME_ID);
  assert.equal(isHex("red"), false);
  assert.equal(isHex("#F85830"), true);
});

test("custom theme mixes bg2 and picks a readable onAccent", () => {
  const theme = resolveTheme(CUSTOM_THEME_ID, {
    mode: "dark",
    bg1: "#6848D8",
    bg3: "#3B2A8C",
    accent: "#F85830",
    highlight: "#FACC15"
  });
  assert.equal(theme.id, CUSTOM_THEME_ID);
  assert.equal(theme.bg2, mixHex("#6848D8", "#3B2A8C", 0.5));
  assert.equal(theme.onAccent, pickOnAccent("#F85830"));
  assert.ok(contrastRatio(theme.onAccent, theme.accent) >= 4.5);
});

test("all ten presets meet WCAG contrast floors", () => {
  const rows = [];
  for (const theme of THEMES) {
    const text = textOn(theme);
    const issues = themeIssues(theme);
    rows.push({
      id: theme.id,
      text1: contrastRatio(text, theme.bg1),
      text2: contrastRatio(text, theme.bg2),
      text3: contrastRatio(text, theme.bg3),
      btn: contrastRatio(theme.onAccent, theme.accent),
      hi: contrastRatio(theme.highlight, theme.bg2)
    });
    assert.equal(issues.textOk, true, `${theme.id} text`);
    assert.equal(issues.buttonOk, true, `${theme.id} button`);
    assert.equal(issues.highlightOk, true, `${theme.id} highlight`);
  }
  assert.equal(rows.length, 10);
});

test("auto-fix darkens a too-light custom dark background so text passes", () => {
  const broken = { mode: "dark", bg1: "#F8FAFC", bg3: "#FFFFFF", accent: "#F85830", highlight: "#FACC15" };
  assert.equal(themeIssues(resolveTheme(CUSTOM_THEME_ID, broken)).textOk, false);
  const fixed = autoFixCustom(broken);
  assert.equal(themeIssues(resolveTheme(CUSTOM_THEME_ID, fixed)).textOk, true);
  assert.ok(fixed.changed.includes("bg1") || fixed.changed.includes("bg3"));
});

test("Hamas violet onAccent was darkened for button contrast", () => {
  assert.equal(THEMES[0].onAccent.toUpperCase(), "#1C1917");
});

test("visitor light mode lightens a dark store palette without dropping the accent", () => {
  const base = resolveTheme(DEFAULT_THEME_ID);
  const light = applyVisitorMode(base, "light");
  assert.equal(base.mode, "dark");
  assert.equal(light.mode, "light");
  assert.equal(light.accent, base.accent);
  assert.equal(light.id, base.id);
  assert.notEqual(light.bg1, base.bg1);
  const same = applyVisitorMode(base, "dark");
  assert.equal(same, base);
});

test("visitor dark mode darkens a light store palette", () => {
  const base = resolveTheme("classic-light");
  const dark = applyVisitorMode(base, "dark");
  assert.equal(base.mode, "light");
  assert.equal(dark.mode, "dark");
  assert.equal(dark.accent, base.accent);
  assert.notEqual(dark.bg3, base.bg3);
});

test("theme-init does not let the store cache overwrite the visitor night/day preference", () => {
  const src = readFileSync(new URL("../assets/js/theme-init.js", import.meta.url), "utf8");
  assert.equal(src.includes("theme = raw.mode"), false);
  assert.match(src, /restore_lang_swap/);
});

test("storefront pages load themes.css", () => {
  for (const name of ["index.html", "product.html", "checkout.html"]) {
    const html = readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
    assert.match(html, /assets\/css\/themes\.css/);
  }
});
