/* Restore — theme initialization (inline script replacement for strict CSP).
   Sets lang/dir plus the cached storefront palette before first paint. */
(() => {
  "use strict";

  const LS_LANG = "restore_lang_v1";
  const LS_THEME = "restore_theme_v1";
  const LS_STORE = "restore_store_theme_vars_v1";
  const HEX = /^#[0-9A-Fa-f]{6}$/;
  const RGBA = /^(?:#[0-9A-Fa-f]{6}|rgba?\()/;
  const ALLOWED = {
    "--bg-1": HEX,
    "--bg-2": HEX,
    "--bg-3": HEX,
    "--accent": HEX,
    "--on-accent": HEX,
    "--highlight": HEX,
    "--text-main": HEX,
    "--text-sub": /^(?:#[0-9A-Fa-f]{6}|rgba?\(|color-mix\()/,
    "--card-bg": RGBA,
    "--card-border": RGBA,
    "--input-bg": HEX,
    "--input-text": HEX,
    "--media-bg": RGBA
  };

  const lang = localStorage.getItem(LS_LANG) === "fr" ? "fr" : "ar";
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === "ar" ? "rtl" : "ltr";
  html.dataset.lang = lang;

  const isDash = /dashboard\.html(?:$|\?)/.test(location.pathname);
  let theme =
    localStorage.getItem(LS_THEME) || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

  function paintCache(raw) {
    if (!raw || typeof raw !== "object") return;
    if (raw.mode === "dark" || raw.mode === "light") theme = raw.mode;
    Object.keys(ALLOWED).forEach((name) => {
      const value = raw[name];
      if (typeof value === "string" && ALLOWED[name].test(value)) html.style.setProperty(name, value);
    });
    const paint = theme === "light" ? raw["--bg-1"] : raw["--bg-3"];
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && HEX.test(String(paint || ""))) meta.setAttribute("content", paint);
  }

  if (!isDash) {
    try {
      paintCache(JSON.parse(localStorage.getItem(LS_STORE) || "null"));
    } catch {
      /* ignore broken cache */
    }
  }

  html.dataset.theme = theme;

  const preconnect = (href, cross) => {
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = href;
    if (cross) link.crossOrigin = "anonymous";
    document.head.appendChild(link);
  };
  preconnect("https://fonts.googleapis.com");
  preconnect("https://fonts.gstatic.com", true);
  const cairo = document.createElement("link");
  cairo.rel = "stylesheet";
  cairo.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap";
  document.head.appendChild(cairo);

  window.RESTORE_THEME_INIT = { lang, theme };
})();
