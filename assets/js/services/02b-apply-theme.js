// @ts-check
/* Writes a resolved store theme onto the document (storefront only). */

import { THEME_CACHE_KEY, themeVars } from "../domain/themes.js";

export function cacheTheme(theme) {
  const vars = themeVars(theme);
  try {
    localStorage.setItem(THEME_CACHE_KEY, JSON.stringify({ id: theme.id, mode: theme.mode, ...vars }));
  } catch {
    /* private mode */
  }
  return vars;
}

function isDashboard() {
  if (document.body?.dataset.page === "dashboard") return true;
  return /dashboard\.html(?:$|\?)/.test(location.pathname);
}

export function applyTheme(theme, { persist = true } = {}) {
  if (isDashboard()) return theme;
  const html = document.documentElement;
  const vars = persist ? cacheTheme(theme) : themeVars(theme);
  html.dataset.theme = theme.mode;
  html.dataset.storeTheme = theme.id;
  for (const [name, value] of Object.entries(vars)) html.style.setProperty(name, value);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme.mode === "light" ? theme.bg1 : theme.bg3);
  return theme;
}
