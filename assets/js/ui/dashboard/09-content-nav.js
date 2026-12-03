// @ts-check
/* dashboard.js → Storefront content and navigation
   Extracted mechanically from the former monolith; shared state lives on `ctx` (see dashboard.js). */

import { mergeSiteSettings } from "../../domain/site-settings.js";

const TRUST_EDITOR_ITEMS = {
  truck: {
    key: "free_delivery",
    icon: "🚚",
    ar: "التوصيل المجاني",
    fr: "Livraison gratuite",
    descriptionAr: "اكتب أين أو متى يكون التوصيل مجانياً.",
    descriptionFr: "Précisez où ou quand la livraison est gratuite."
  },
  shield: {
    key: "warranty_label",
    icon: "🛡️",
    ar: "الضمان",
    fr: "Garantie",
    descriptionAr: "اكتب مدة الضمان التي تقدمها فعلاً.",
    descriptionFr: "Indiquez la durée de garantie réellement proposée."
  },
  return: {
    key: "return_days",
    icon: "↩",
    ar: "الإرجاع",
    fr: "Retours",
    descriptionAr: "تظهر مدة الإرجاع تلقائياً في المتجر.",
    descriptionFr: "Le délai de retour s’affiche automatiquement."
  },
  badgeCheck: {
    key: "checked_experts",
    icon: "✓",
    ar: "فحص المنتجات",
    fr: "Vérification des produits",
    descriptionAr: "أخبر الزبون كيف يتم فحص المنتجات.",
    descriptionFr: "Expliquez comment les produits sont vérifiés."
  }
};

/** @param {DashboardCtx} ctx */
export function install(ctx) {
  Object.assign(ctx, { isoLocal, directImageEditor, viewContent, navEditor, saveNavEditor });
  function isoLocal(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (number) => String(number).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function directImageEditor(label, path, value = "") {
    return `<div class="field"><label>${ctx.esc(label)}</label><div class="image-field">
      <span class="image-preview"><img data-preview-for="${ctx.esc(path)}" src="${ctx.esc(value || "assets/img/favicon.svg")}" alt=""></span>
      <div class="grow">
        <input data-path="${ctx.esc(path)}" value="${ctx.esc(value)}" placeholder="assets/img/...">
        <label class="upload-btn">${ctx.icon("upload")} ${ctx.dt("رفع صورة", "Téléverser")}<input type="file" accept="image/*" data-upload-path="${ctx.esc(path)}" data-upload-target="direct"></label>
      </div>
    </div></div>`;
  }

  function trustEditorItem(item, index, siteSettings) {
    const definition = TRUST_EDITOR_ITEMS[item.icon];
    if (!definition) {
      const labelPath = `settings.trustBar.${index}.label`;
      return `<article class="trust-editor-card trust-editor-custom">
        <header class="trust-editor-head">
          <span class="trust-editor-icon" aria-hidden="true">✦</span>
          <div class="trust-editor-title"><strong>${ctx.esc(ctx.lng(item.label) || ctx.dt("ميزة إضافية", "Avantage supplémentaire"))}</strong><small>${ctx.dt("يمكنك تعديل العبارة أو حذفها.", "Modifiez le texte ou supprimez cet élément.")}</small></div>
          <button type="button" class="btn btn-sm btn-danger" data-action="remove-trust" data-index="${index}" aria-label="${ctx.dt("حذف الميزة", "Supprimer l’avantage")}" title="${ctx.dt("حذف", "Supprimer")}">${ctx.icon("trash")}</button>
        </header>
        <div class="trust-editor-fields">
          <label class="trust-language-field"><span>${ctx.dt("النص بالعربية", "Texte en arabe")}</span><input data-path="${labelPath}.ar" value="${ctx.esc(item.label?.ar || "")}" dir="rtl"></label>
          <label class="trust-language-field"><span>Français</span><input data-path="${labelPath}.fr" value="${ctx.esc(item.label?.fr || "")}" dir="ltr"></label>
        </div>
      </article>`;
    }

    const base = `settings.siteSettings.${definition.key}`;
    const row = siteSettings[definition.key] || { value: {}, is_visible: true };
    const toggle = ctx.directToggle(
      ctx.dt("إظهار في المتجر", "Afficher sur la boutique"),
      `${base}.is_visible`,
      row.is_visible !== false
    );
    const fields =
      definition.key === "return_days"
        ? `<label class="trust-days-field"><span>${ctx.dt("مدة الإرجاع", "Délai de retour")}</span><span class="trust-days-control"><input type="number" min="1" max="90" step="1" inputmode="numeric" data-path="${base}.value" value="${ctx.esc(row.value ?? 10)}"><span>${ctx.dt("أيام", "jours")}</span></span><small>${ctx.dt("تُكتب العبارة للزبون تلقائياً حسب هذا الرقم.", "Le texte affiché au client est généré automatiquement selon ce nombre.")}</small></label>`
        : `<div class="trust-editor-fields">
            <label class="trust-language-field"><span>${ctx.dt("النص بالعربية", "Texte en arabe")}</span><input data-path="${base}.value.ar" value="${ctx.esc(row.value?.ar || "")}" dir="rtl"></label>
            <label class="trust-language-field"><span>Français</span><input data-path="${base}.value.fr" value="${ctx.esc(row.value?.fr || "")}" dir="ltr"></label>
          </div>`;

    return `<article class="trust-editor-card">
      <header class="trust-editor-head">
        <span class="trust-editor-icon" aria-hidden="true">${definition.icon}</span>
        <div class="trust-editor-title"><strong>${ctx.esc(ctx.dt(definition.ar, definition.fr))}</strong><small>${ctx.esc(ctx.dt(definition.descriptionAr, definition.descriptionFr))}</small></div>
        <div class="trust-editor-toggle">${toggle}</div>
      </header>
      ${fields}
    </article>`;
  }

  function viewContent() {
    const settings = ctx.model.settings;
    settings.siteSettings = mergeSiteSettings(settings.siteSettings, settings);
    const trustItems = (settings.trustBar || []).map((item, index) =>
      trustEditorItem(item, index, settings.siteSettings)
    );
    return `
      <div class="dash-view-head">
        <div><h2>${ctx.dt("القائمة والتذييل", "Menu & pied de page")}</h2><p>${ctx.dt("عدّل مزايا المتجر، روابط القائمة، وما يظهر أسفل الصفحة.", "Modifiez les avantages, le menu et les liens en bas de page.")}</p></div>
        <div class="dash-view-actions"><button class="btn btn-primary" data-action="save-draft">${ctx.icon("check")} ${ctx.dt("حفظ المسودة", "Enregistrer")}</button></div>
      </div>
      <div class="dash-tabs">
        <button class="active" type="button" data-dash-tab="content-trust">${ctx.dt("مزايا المتجر", "Avantages boutique")}</button>
        <button type="button" data-dash-tab="content-nav">${ctx.dt("قائمة المتجر", "Menu")}</button>
        <button type="button" data-dash-tab="content-footer">${ctx.dt("روابط أسفل المتجر", "Liens de pied de page")}</button>
      </div>
      <div class="dash-panel active" data-dash-panel="content-trust">
        <article class="dash-card"><div class="dash-card-head"><h3>${ctx.dt("المزايا التي يراها الزبون", "Avantages visibles par les clients")}</h3><button type="button" data-action="add-trust">${ctx.icon("plus")} ${ctx.dt("إضافة ميزة", "Ajouter un avantage")}</button></div><div class="dash-card-body">
          <div class="trust-editor-intro"><span aria-hidden="true">ℹ</span><p>${ctx.dt("أوقف المفتاح لإخفاء ميزة. اكتب النص بالعربية والفرنسية؛ لا تحتاج إلى تغيير أيقونة أو رمز.", "Désactivez l’interrupteur pour masquer un avantage. Écrivez le texte en arabe et en français ; aucun code d’icône n’est nécessaire.")}</p></div>
          <div class="trust-editor-grid">${trustItems.length ? trustItems.join("") : `<div class="empty-dash">${ctx.dt("لا توجد مزايا معروضة حالياً.", "Aucun avantage configuré pour le moment.")}</div>`}</div>
        </div></article>
      </div>
      <div class="dash-panel" data-dash-panel="content-nav">
        <article class="dash-card"><div class="dash-card-head"><h3>${ctx.dt("قائمة التنقل", "Navigation")}</h3><button data-action="add-nav">${ctx.icon("plus")} ${ctx.dt("إضافة عنصر", "Ajouter")}</button></div><div class="dash-card-body">
          <div class="list-editor">${(settings.navigation || []).map((item, index) => `<div class="list-row"><div class="grow"><strong>${ctx.esc(ctx.lng(item.label))}</strong><small class="handle">${ctx.esc(item.href)}</small></div>${ctx.directToggle("", `settings.navigation.${index}.visible`, item.visible !== false)}<button class="btn btn-sm btn-soft" data-action="edit-nav" data-index="${index}">${ctx.icon("edit")}</button><button class="btn btn-sm btn-soft" data-action="delete-nav" data-index="${index}">${ctx.icon("trash")}</button></div>`).join("")}</div>
          <p class="form-note u-mt-10">${ctx.dt("كل عنصر يمكن أن يحتوي على قائمة فرعية. استخدم محرر العنصر لإضافة روابط مثل S24 Series أو iPhone 16.", "Chaque entrée peut contenir un sous-menu. Utilisez l’éditeur pour ajouter des liens comme Galaxy S24.")}</p>
        </div></article>
      </div>
      <div class="dash-panel" data-dash-panel="content-footer">
        <article class="dash-card"><div class="dash-card-head"><h3>${ctx.dt("أعمدة التذييل", "Colonnes du pied de page")}</h3></div><div class="dash-card-body dash-form">
          ${(settings.footerColumns || []).map((column, index) => `<div class="form-section"><h4>${ctx.dt("عمود", "Colonne")} ${index + 1}</h4><div class="form-grid">${["ar", "fr"].map((language) => `<div class="field"><label>${language.toUpperCase()}</label><input data-path="settings.footerColumns.${index}.title.${language}" value="${ctx.esc(column.title?.[language] || "")}" dir="${language === "ar" ? "rtl" : "ltr"}"></div>`).join("")}</div><div class="field u-mt-8"><label>${ctx.dt("روابط (اسم|رابط في كل سطر)", "Liens (nom|URL par ligne)")}</label><textarea rows="4" data-lines-path="settings.footerColumns.${index}.links">${ctx.esc((column.links || []).map((link) => `${link.label?.ar || ""}|${link.label?.fr || ""}|${link.href}`).join("\n"))}</textarea></div></div>`).join("")}
          <button class="btn btn-soft" data-action="add-footer-column">${ctx.icon("plus")} ${ctx.dt("إضافة عمود", "Ajouter une colonne")}</button>
        </div></article>
      </div>`;
  }

  function navEditor(index) {
    const isNew = index == null;
    const buffer = isNew
      ? {
          id: `nav-${Date.now().toString(36)}`,
          label: { ar: "عنصر جديد", fr: "Nouvel élément" },
          href: "collection.html?handle=all",
          visible: true,
          sub: []
        }
      : ctx.clone(ctx.model.settings.navigation[index]);
    ctx.editBuffer = buffer;
    ctx.openModal(
      isNew ? ctx.dt("عنصر قائمة", "Élément de navigation") : ctx.lng(buffer.label),
      `
      <div class="form-grid">
        ${ctx.editBi(ctx.dt("الاسم", "Nom"), "label", buffer.label)}
        ${ctx.editInput(ctx.dt("الرابط", "Lien"), "href", { value: buffer.href })}
        <div class="field span-2"><label>${ctx.dt("قائمة فرعية (اسم عربي|اسم فرنسي|رابط في كل سطر)", "Sous-menu (nom AR|nom FR|URL par ligne)")}</label><textarea rows="6" data-subnav>${ctx.esc((buffer.sub || []).map((item) => `${item.label?.ar || ""}|${item.label?.fr || ""}|${item.href}`).join("\n"))}</textarea></div>
        ${ctx.editToggle(ctx.dt("ظاهر", "Visible"), "visible", buffer.visible !== false)}
      </div>`,
      {
        footer: ctx.editorFooter(!isNew, "delete-nav-buffer"),
        onMount: () => {
          ctx.pendingNavIndex = isNew ? null : index;
        }
      }
    );
  }
  ctx.pendingNavIndex = null;

  function saveNavEditor() {
    const item = ctx.editBuffer;
    if (!item) return;
    const subNode = ctx.$("[data-subnav]");
    item.sub = (subNode?.value || "")
      .split("\n")
      .map((line) => {
        const [ar, fr, href] = line.split("|").map((part) => part.trim());
        return ar && href ? { label: { ar, fr: fr || ar }, href } : null;
      })
      .filter(Boolean);
    if (ctx.pendingNavIndex == null) ctx.model.settings.navigation.push(item);
    else ctx.model.settings.navigation[ctx.pendingNavIndex] = item;
    ctx.saveDraftNow();
    ctx.closeModal();
    ctx.renderRoute();
    ctx.toast(ctx.dt("تم حفظ عنصر القائمة", "Navigation enregistrée"), "good");
  }
}
