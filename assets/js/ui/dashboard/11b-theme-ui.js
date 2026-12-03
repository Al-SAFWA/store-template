// @ts-check
/* Dashboard storefront-theme picker (markup only). */

import {
  CUSTOM_THEME_ID,
  DEFAULT_THEME_ID,
  THEMES,
  resolveTheme,
  swatchVars,
  themeIssues
} from "../../domain/themes.js";

export function ensureThemeUi(ctx) {
  if (ctx.themeUi) return ctx.themeUi;
  const savedId = ctx.model?.settings?.themeId || DEFAULT_THEME_ID;
  const savedCustom = ctx.model?.settings?.customTheme;
  const custom = resolveTheme(CUSTOM_THEME_ID, savedCustom);
  ctx.themeUi = {
    filter: "all",
    builder: savedId === CUSTOM_THEME_ID,
    selectedId: savedId,
    custom: {
      mode: custom.mode,
      bg1: custom.bg1,
      bg3: custom.bg3,
      accent: custom.accent,
      highlight: custom.highlight
    }
  };
  return ctx.themeUi;
}

function previewTheme(ctx) {
  const ui = ensureThemeUi(ctx);
  if (ui.selectedId === CUSTOM_THEME_ID) return resolveTheme(CUSTOM_THEME_ID, ui.custom);
  return resolveTheme(ui.selectedId);
}

function liveMock(ctx, theme) {
  const light = theme.mode === "light" ? " is-light" : "";
  return `<div class="theme-live${light}" data-sv="${ctx.esc(swatchVars(theme))}">
    <div class="theme-live-head"><span></span><span></span><span></span></div>
    <div class="theme-live-card">
      <span class="theme-live-badge">${ctx.esc(ctx.dt("جديد", "Nouveau"))}</span>
      <strong class="theme-live-title">${ctx.esc(ctx.dt("هاتف للتجربة", "Téléphone démo"))}</strong>
      <span class="theme-live-price">12 000</span>
      <span class="theme-live-btn">${ctx.esc(ctx.dt("أضف للسلة", "Ajouter"))}</span>
    </div>
  </div>`;
}

function themeCard(ctx, theme, activeId) {
  const on = theme.id === activeId ? " is-on" : "";
  return `<button type="button" class="theme-pick${on}" data-action="pick-theme" data-id="${ctx.esc(theme.id)}">
    <span class="theme-pick-grad" data-sv="${ctx.esc(swatchVars(theme))}"></span>
    <span class="theme-pick-meta">
      <span class="theme-pick-name">${ctx.esc(theme.name)}</span>
      <span class="theme-pick-dot" data-sv="accent:${ctx.esc(theme.accent)}"></span>
    </span>
    ${on ? `<span class="theme-pick-check" aria-hidden="true">✓</span>` : ""}
  </button>`;
}

function filterBar(ctx, filter) {
  const btn = (id, ar, fr) =>
    `<button type="button" class="theme-filter${filter === id ? " is-on" : ""}" data-action="theme-filter" data-id="${id}">${ctx.esc(ctx.dt(ar, fr))}</button>`;
  return `<div class="theme-filters">${btn("all", "الكل", "Tous")}${btn("dark", "داكن", "Sombre")}${btn("light", "فاتح", "Clair")}</div>`;
}

function colorField(ctx, key, ar, fr, value) {
  const hex = ctx.esc(value);
  return `<label class="theme-color">
    <span>${ctx.esc(ctx.dt(ar, fr))}</span>
    <span class="theme-color-row">
      <input type="color" data-theme-field="${key}" value="${hex}">
      <input type="text" data-theme-field="${key}" dir="ltr" maxlength="7" value="${hex}">
    </span>
  </label>`;
}

function builder(ctx, ui, theme) {
  const issues = themeIssues(theme);
  const notes = [];
  if (!issues.textOk) notes.push(`<p class="theme-warn is-block">${ctx.esc(issues.textMsg)}</p>`);
  if (!issues.buttonOk) notes.push(`<p class="theme-warn">${ctx.esc(issues.buttonMsg)}</p>`);
  if (!issues.highlightOk) notes.push(`<p class="theme-warn">${ctx.esc(issues.highlightMsg)}</p>`);
  const options = THEMES.map((item) => `<option value="${ctx.esc(item.id)}">${ctx.esc(item.name)}</option>`).join("");
  return `<div class="theme-builder">
    <h4>${ctx.esc(ctx.dt("منشئ الثيم المخصص", "Créateur de thème"))}</h4>
    <label class="theme-color"><span>${ctx.esc(ctx.dt("وضع الثيم", "Mode"))}</span>
      <select data-theme-field="mode">
        <option value="dark" ${ui.custom.mode === "dark" ? "selected" : ""}>${ctx.esc(ctx.dt("داكن", "Sombre"))}</option>
        <option value="light" ${ui.custom.mode === "light" ? "selected" : ""}>${ctx.esc(ctx.dt("فاتح", "Clair"))}</option>
      </select>
    </label>
    ${colorField(ctx, "bg1", "لون الخلفية العلوي", "Fond haut", ui.custom.bg1)}
    ${colorField(ctx, "bg3", "لون الخلفية السفلي", "Fond bas", ui.custom.bg3)}
    ${colorField(ctx, "accent", "لون الأزرار والشارات", "Boutons et badges", ui.custom.accent)}
    ${colorField(ctx, "highlight", "لون التمييز", "Couleur d’accent", ui.custom.highlight)}
    <label class="theme-color"><span>${ctx.esc(ctx.dt("ابدأ من ثيم جاهز", "Partir d’un thème"))}</span>
      <select data-action="theme-from-preset">${options}</select>
    </label>
    ${notes.join("")}
    <p class="form-note">${ctx.esc(ctx.dt("يُصلح الموقع تلقائياً تباين الألوان قبل حفظها حتى يبقى النص مقروءاً.", "Le contraste est corrigé automatiquement avant l’enregistrement pour garder le texte lisible."))}</p>
    <div class="theme-builder-actions">
      <button type="button" class="btn btn-soft" data-action="autofix-theme">${ctx.esc(ctx.dt("إصلاح تلقائي", "Correction auto"))}</button>
      <button type="button" class="btn btn-soft" data-action="reset-custom-theme">${ctx.esc(ctx.dt("إعادة ضبط", "Réinitialiser"))}</button>
    </div>
  </div>`;
}

export function renderStoreThemes(ctx) {
  const ui = ensureThemeUi(ctx);
  const active = previewTheme(ctx);
  const list = THEMES.filter((theme) => ui.filter === "all" || theme.mode === ui.filter);
  const cards = list.map((theme) => themeCard(ctx, theme, ui.selectedId)).join("");
  const customOn = ui.selectedId === CUSTOM_THEME_ID ? " is-on" : "";
  const customTheme = resolveTheme(CUSTOM_THEME_ID, ui.custom);
  const customCard = `<button type="button" class="theme-pick theme-pick-custom${customOn}" data-action="open-theme-builder">
    <span class="theme-pick-grad" data-sv="${ctx.esc(swatchVars(customTheme))}"></span>
    <span class="theme-pick-meta"><span class="theme-pick-name">${ctx.esc(ctx.dt("ثيم مخصص", "Thème personnalisé"))}</span><span class="theme-pick-plus">+</span></span>
    ${customOn ? `<span class="theme-pick-check" aria-hidden="true">✓</span>` : ""}
  </button>`;
  return `<article class="dash-card u-mt-14" id="store-themes">
    <div class="dash-card-head"><h3>${ctx.esc(ctx.dt("مظهر الموقع", "Apparence du site"))}</h3></div>
    <div class="dash-card-body">
      <p class="form-note">${ctx.esc(ctx.dt("الثيم الافتراضي هو هوية حماس فون. الحفظ يطبّق الشكل على المتجر فوراً.", "Le thème Hamas Phone est le défaut. L’enregistrement s’applique tout de suite."))}</p>
      ${filterBar(ctx, ui.filter)}
      <div class="theme-grid">${cards}${customCard}</div>
      <div class="theme-preview-wrap">
        <h4>${ctx.esc(ctx.dt("معاينة حية", "Aperçu live"))}</h4>
        ${liveMock(ctx, active)}
      </div>
      ${ui.builder ? builder(ctx, ui, active) : ""}
      <div class="theme-save-row">
        <button type="button" class="btn btn-primary" data-action="save-theme">${ctx.esc(ctx.dt("حفظ الثيم", "Enregistrer le thème"))}</button>
        <button type="button" class="btn btn-soft" data-action="reset-theme">${ctx.esc(ctx.dt("الرجوع للافتراضي", "Thème par défaut"))}</button>
      </div>
    </div>
  </article>`;
}
