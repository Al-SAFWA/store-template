// @ts-check
/* Dashboard Test button: fetch pages, render screens, inspect catalog. Read-only. */

import { collectAssetUrls, inspectState, isStoreError } from "../../domain/site-test.js";
import { validateCheckout } from "../storefront/12b-checkout-flow.js";

/** @param {DashboardCtx} ctx */
export function install(ctx) {
  Object.assign(ctx, { runSiteTest, copySiteTestReport });

  const PAGES = [
    ["index.html", "home"],
    ["collection.html", "collection"],
    ["product.html", "product"],
    ["checkout.html", "checkout"],
    ["account.html", "account"],
    ["wishlist.html", "wishlist"],
    ["page.html", "page"],
    ["dashboard.html", "dashboard"]
  ];
  const SHELLS = [
    "assets/js/app.js",
    "assets/js/dashboard.js",
    "assets/js/theme-init.js",
    "assets/css/styles.css",
    "assets/css/restore.css",
    "assets/css/themes.css",
    "assets/css/dashboard.css"
  ];
  const VIEWS = [
    ["overview", "viewOverview"],
    ["orders", "viewOrders"],
    ["products", "viewProducts"],
    ["categories", "viewCategories"],
    ["reviews", "viewReviews"],
    ["content", "viewContent"],
    ["homepage", "viewHomepage"],
    ["appearance", "viewAppearance"],
    ["marketing", "viewMarketing"],
    ["pages", "viewPages"],
    ["payments", "viewPayments"],
    ["store-info", "viewStoreInfo"],
    ["texts", "viewSiteTexts"],
    ["team", "viewTeam"],
    ["settings", "viewSettings"],
    ["audit", "viewAudit"],
    ["profile", "viewProfile"]
  ];

  function finding(status, id, ar, fr, detail = "") {
    return { status, id, ar, fr, detail: String(detail || "") };
  }

  async function probe(url, timeout = 8000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      const kind = `${res.headers.get("content-type") || ""} ${url}`;
      const asText = /html|javascript|css|json|xml|text|\.html|\.js|\.css/i.test(kind);
      const text = asText ? await res.text() : "";
      if (!asText && res.ok) await res.body?.cancel?.().catch(() => null);
      return { url, ok: res.ok, status: res.status, size: text.length, text };
    } catch (error) {
      const aborted = /** @type {any} */ (error)?.name === "AbortError";
      return {
        url,
        ok: false,
        status: 0,
        size: 0,
        text: "",
        error: aborted ? "timeout" : String(error?.message || error)
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async function mapPool(items, limit, fn) {
    const out = new Array(items.length);
    let index = 0;
    async function worker() {
      while (index < items.length) {
        const current = index;
        index += 1;
        out[current] = await fn(items[current]);
      }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) || 1 }, worker));
    return out;
  }

  async function probePages(handle) {
    const rows = [];
    const list = PAGES.map(([url, id]) => {
      if (id === "product" && handle) return [`product.html?handle=${encodeURIComponent(handle)}`, id];
      return [url, id];
    });
    for (const [url, id] of list) {
      const hit = await probe(url);
      if (!hit.ok) {
        rows.push(
          finding(
            "fail",
            `page-${id}`,
            `صفحة ${id} لا تُفتح`,
            `Page ${id} injoignable`,
            `${url} → ${hit.status || hit.error}`
          )
        );
        continue;
      }
      const shell = hit.text.includes("assets/js/app.js") || hit.text.includes("assets/js/dashboard.js");
      if (hit.text && !shell) {
        rows.push(
          finding(
            "lie",
            `page-${id}`,
            `صفحة ${id} تُفتح لكن بلا سكربت التطبيق`,
            `Page ${id} s’ouvre sans script app`,
            url
          )
        );
      } else {
        rows.push(finding("pass", `page-${id}`, `صفحة ${id} تُفتح`, `Page ${id} OK`, `${hit.status}`));
      }
    }
    return rows;
  }

  async function probeFiles(urls) {
    const unique = [...new Set(urls)].slice(0, 48);
    const hits = await mapPool(unique, 6, (url) => probe(url));
    const missing = hits.filter((hit) => !hit.ok).map((hit) => `${hit.url} (${hit.status || hit.error})`);
    if (!unique.length) return [finding("pass", "assets-none", "لا ملفات إضافية للفحص", "Pas de fichiers extra")];
    if (missing.length) {
      return [
        finding(
          "lie",
          "assets",
          `${missing.length} ملف/صورة يشير لها الكتالوج لكنها لا تُحمَّل`,
          `${missing.length} fichiers catalogués introuvables`,
          missing.slice(0, 10).join(" · ")
        )
      ];
    }
    return [finding("pass", "assets", `${unique.length} ملف/صورة تُحمَّل`, `${unique.length} fichiers joignables`)];
  }

  function probeViews() {
    const broken = [];
    const empty = [];
    const html = [];
    for (const [id, name] of VIEWS) {
      const fn = ctx[name];
      if (typeof fn !== "function") {
        broken.push(id);
        continue;
      }
      try {
        const markup = String(fn.call(ctx) || "");
        html.push(markup);
        if (markup.length < 40) empty.push(id);
      } catch (error) {
        broken.push(`${id}:${error?.message || error}`);
      }
    }
    const rows = [];
    if (broken.length)
      rows.push(
        finding("fail", "dash-views", "شاشات الداشبورد ترمي خطأ", "Écrans dashboard en erreur", broken.join(" · "))
      );
    if (empty.length)
      rows.push(finding("lie", "dash-empty", "شاشات تُرسم فارغة", "Écrans dashboard vides", empty.join(", ")));
    if (!broken.length) {
      rows.push(
        finding("pass", "dash-views", `${VIEWS.length} شاشة تُرسم بلا خطأ`, `${VIEWS.length} écrans sans exception`)
      );
    }
    return { rows, html };
  }

  function probeActions(htmlChunks) {
    const names = new Set();
    for (const html of htmlChunks) {
      for (const match of String(html).matchAll(/data-action="([^"]+)"/g)) names.add(match[1]);
    }
    const table = { ...(ctx.formActions || {}), ...(ctx.settingsActions || {}) };
    const missing = [...names].filter((name) => typeof table[name] !== "function");
    if (missing.length) {
      return [
        finding(
          "fail",
          "actions",
          "أزرار ظاهرة بلا معالج — الضغط لا يفعل شيئاً",
          "Boutons visibles sans handler",
          missing.join(", ")
        )
      ];
    }
    return [finding("pass", "actions", `${names.size} زر مربوط بمعالج`, `${names.size} boutons câblés`)];
  }

  function probeCheckoutEngine() {
    const rows = [];
    const closed = validateCheckout({ form: { name: "A", phone: "12345678", address: "NKC" }, open: false });
    if (closed.ok)
      rows.push(
        finding(
          "lie",
          "co-closed",
          "التحقق يقول الطلب مسموح والمتجر مغلق",
          "Checkout OK alors que la boutique est fermée"
        )
      );
    else rows.push(finding("pass", "co-closed", "المتجر المغلق يرفض الطلب", "Boutique fermée refuse la commande"));

    const missing = validateCheckout({ form: { name: "", phone: "", address: "" }, open: true });
    if (missing.ok) rows.push(finding("lie", "co-empty", "نموذج فارغ يُقبل كطلب صالح", "Formulaire vide accepté"));
    else rows.push(finding("pass", "co-empty", "النموذج الفارغ يُرفض", "Formulaire vide refusé"));

    const ok = validateCheckout({ form: { name: "اختبار", phone: "12345678", address: "نواكشوط" }, open: true });
    if (!ok.ok)
      rows.push(
        finding("fail", "co-valid", "طلب مكتمل يُرفض بالخطأ", "Commande complète refusée à tort", ok.code || "")
      );
    else
      rows.push(
        finding("pass", "co-valid", "طلب مكتمل يمر على قواعد التحقق", "Commande complète acceptée par les règles")
      );
    return rows;
  }

  async function pingSupabase(url, key, table) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(`${url}/rest/v1/${table}?select=id&limit=1`, {
        signal: ctrl.signal,
        headers: { apikey: key, Authorization: `Bearer ${key}` }
      });
      if (res.ok)
        return finding("pass", "remote", "Supabase يرد على الكتالوج", "Supabase catalogue OK", String(res.status));
      return finding(
        "fail",
        "remote",
        "Supabase لا يرد على الكتالوج",
        "Supabase catalogue injoignable",
        String(res.status)
      );
    } catch (error) {
      return finding(
        "fail",
        "remote",
        "فشل الاتصال بـ Supabase",
        "Échec réseau Supabase",
        String(error?.message || error)
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async function probeRemote() {
    if (!ctx.R.remote) return [];
    const url = String(ctx.R.config?.supabaseUrl || ctx.CFG?.supabaseUrl || "").replace(/\/$/, "");
    const key = ctx.R.config?.supabaseAnonKey || ctx.CFG?.supabaseAnonKey || "";
    if (!url || !key) {
      return [finding("lie", "remote-cfg", "الوضع بعيد بلا عنوان Supabase", "Mode distant sans URL Supabase")];
    }
    return [await pingSupabase(url, key, ctx.R.CFG?.productsTable || "restore_products")];
  }

  function probeErrors() {
    const rows = typeof ctx.R.readErrors === "function" ? ctx.R.readErrors() : [];
    const ours = rows.filter(isStoreError);
    if (!ours.length) {
      const ignored = rows.length ? `${rows.length} hors-app` : "";
      return [finding("pass", "errors", "لا أخطاء من المتجر على هذا الجهاز", "Aucune erreur boutique", ignored)];
    }
    return [
      finding(
        "fail",
        "errors",
        `${ours.length} خطأ مسجّل على الجهاز`,
        `${ours.length} erreurs locales`,
        ours[0]?.message || ""
      )
    ];
  }

  function labelOf(row) {
    return ctx.dashLang === "fr" ? row.fr : row.ar;
  }

  function groupHTML(title, rows, tone) {
    if (!rows.length) return "";
    const items = rows
      .map((row) => {
        const detail = row.detail ? `<small dir="ltr">${ctx.esc(row.detail)}</small>` : "";
        return `<div class="site-test-row is-${tone}"><strong>${ctx.esc(labelOf(row))}</strong>${detail}</div>`;
      })
      .join("");
    return `<section class="site-test-group"><h4>${ctx.esc(title)} (${rows.length})</h4>${items}</section>`;
  }

  function reportHTML(findings) {
    const pass = findings.filter((row) => row.status === "pass");
    const lie = findings.filter((row) => row.status === "lie");
    const fail = findings.filter((row) => row.status === "fail");
    return `
      <div class="site-test-sum">
        <div class="site-test-stat pass"><small>${ctx.dt("يعمل زي الفل", "Ça marche")}</small><strong>${pass.length}</strong></div>
        <div class="site-test-stat lie"><small>${ctx.dt("يقول إنه يعمل ولا يعمل", "Dit OK, mais non")}</small><strong>${lie.length}</strong></div>
        <div class="site-test-stat fail"><small>${ctx.dt("لا يعمل", "Ne marche pas")}</small><strong>${fail.length}</strong></div>
      </div>
      <p class="form-note">${ctx.dt("فحص للقراءة فقط: لا ينشر ولا يرسل طلبات ولا يغيّر بيانات التاجر.", "Lecture seule : ni publication, ni commande, ni modification.")}</p>
      ${groupHTML(ctx.dt("لا يعمل أصلاً", "Ne marche pas"), fail, "fail")}
      ${groupHTML(ctx.dt("يظهر أنه شغال وهو متعطل", "Semble OK mais cassé"), lie, "lie")}
      ${groupHTML(ctx.dt("يشتغل زي الفل", "Fonctionne"), pass, "pass")}`;
  }

  function reportText(findings) {
    const pass = findings.filter((row) => row.status === "pass").length;
    const lie = findings.filter((row) => row.status === "lie").length;
    const fail = findings.filter((row) => row.status === "fail").length;
    const lines = [
      "SITE TEST",
      `time ${new Date().toISOString()}`,
      `score pass ${pass}  lie ${lie}  fail ${fail}  total ${findings.length}`,
      "",
      ...findings.map((row) => `${row.status.toUpperCase()}  ${row.id}  ${labelOf(row)}  ${row.detail || ""}`.trimEnd())
    ];
    return lines.join("\n");
  }

  async function runAll() {
    const state = ctx.model || {};
    const handle = (state.products || []).find((row) => row?.handle)?.handle || "";
    const extras = {
      remote: Boolean(ctx.R.remote),
      sessionMode: ctx.session?.mode || ""
    };
    const views = probeViews();
    const findings = [
      ...inspectState(state, extras),
      ...views.rows,
      ...probeActions(views.html),
      ...probeCheckoutEngine(),
      ...(await probePages(handle)),
      ...(await probeFiles([...SHELLS, ...collectAssetUrls(state)])),
      ...(await probeRemote()),
      ...probeErrors()
    ];
    const rank = { fail: 0, lie: 1, pass: 2 };
    findings.sort((a, b) => rank[a.status] - rank[b.status] || a.id.localeCompare(b.id));
    return findings;
  }

  async function runSiteTest() {
    if (ctx.siteTestRunning) return;
    ctx.siteTestRunning = true;
    const footer = `<button type="button" class="btn btn-soft" data-action="copy-site-test">${ctx.dt("نسخ التقرير", "Copier le rapport")}</button><button type="button" class="btn btn-primary" data-action="close-modal">${ctx.dt("إغلاق", "Fermer")}</button>`;
    ctx.openModal(
      ctx.dt("Test", "Test"),
      `<p class="site-test-wait">${ctx.dt("جارٍ تجريب الصفحات والشاشات والقواعد…", "Test des pages, écrans et règles…")}</p>`,
      {
        wide: true,
        footer
      }
    );
    try {
      const findings = await runAll();
      ctx.siteTestReport = reportText(findings);
      const body = ctx.modalRoot.querySelector(".dash-modal-body");
      if (body) body.innerHTML = reportHTML(findings);
      else ctx.openModal(ctx.dt("Test", "Test"), reportHTML(findings), { wide: true, footer });
    } catch (error) {
      ctx.siteTestReport = String(error?.message || error);
      const body = ctx.modalRoot.querySelector(".dash-modal-body");
      const html = `<p class="site-test-row is-fail"><strong>${ctx.esc(ctx.siteTestReport)}</strong></p>`;
      if (body) body.innerHTML = html;
      ctx.toast(ctx.dt("فشل تشغيل Test", "Échec du Test"), "error");
    } finally {
      ctx.siteTestRunning = false;
    }
  }

  async function copySiteTestReport(node) {
    const text = ctx.siteTestReport || "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.className = "site-test-clip";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    if (node) node.textContent = ctx.dt("تم النسخ", "Copié");
    ctx.toast(ctx.dt("تم نسخ التقرير", "Rapport copié"), "good");
  }
}
