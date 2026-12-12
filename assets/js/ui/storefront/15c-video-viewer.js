// @ts-check
/* Storefront video viewer: a full-screen, vertical snap feed (scroll, swipe or arrow keys to the next video).
   YouTube videos play in an embedded player; uploaded video files play in the browser's own player.
   Only the video in view is loaded, so the others cost nothing. Titles and links are set as text, never as HTML. */
import { visibleVideos } from "../../domain/video-links.js";

/** @param {any} ctx Shared storefront context (see app.js). */
export function install(ctx) {
  Object.assign(ctx, { openVideoViewer, closeVideoViewer });
  /** @type {null | { root: HTMLElement, feed: HTMLElement, slides: HTMLElement[], items: any[], active: number, observer: IntersectionObserver | null, opener: any, onKey: (e: KeyboardEvent) => void, onFullscreen: () => void }} */
  let view = null;

  const isAr = () => ctx.R.lang === "ar";
  const tr = (ar, fr) => (isAr() ? ar : fr);
  const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  /** Opens the viewer on the video at `startIndex`, in the order the owner set. */
  function openVideoViewer(startIndex = 0) {
    const items = visibleVideos(ctx.SET.videos || []);
    if (!items.length) return;
    if (view) closeVideoViewer();
    const root = document.createElement("div");
    root.className = "vv";
    root.dir = isAr() ? "rtl" : "ltr";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", tr("الفيديوهات", "Vidéos"));
    root.innerHTML = `
      <header class="vv-top">
        <button class="vv-btn" type="button" data-vv-close aria-label="${ctx.esc(tr("إغلاق", "Fermer"))}">${ctx.ICON.close}</button>
        <span class="vv-counter" dir="ltr" aria-live="polite"></span>
        <button class="vv-btn" type="button" data-vv-full aria-label="${ctx.esc(tr("ملء الشاشة", "Plein écran"))}">${ctx.ICON.expand}</button>
      </header>
      <div class="vv-feed"></div>
      <div class="vv-nav">
        <button class="vv-btn" type="button" data-vv-step="-1" aria-label="${ctx.esc(tr("الفيديو السابق", "Vidéo précédente"))}">${ctx.ICON.chevronUp}</button>
        <button class="vv-btn" type="button" data-vv-step="1" aria-label="${ctx.esc(tr("الفيديو التالي", "Vidéo suivante"))}">${ctx.ICON.chevronDown}</button>
      </div>`;
    const feed = /** @type {HTMLElement} */ (root.querySelector(".vv-feed"));
    const slides = items.map((item, index) => buildSlide(item, index));
    slides.forEach((slide) => feed.appendChild(slide));
    view = {
      root,
      feed,
      slides,
      items,
      active: -1,
      observer: null,
      opener: document.activeElement,
      onKey: () => {},
      onFullscreen: () => {}
    };

    root.addEventListener("click", onClick);
    view.onKey = onKey;
    view.onFullscreen = () => {
      const full = document.fullscreenElement === root;
      root.querySelector("[data-vv-full]")?.setAttribute("aria-pressed", String(full));
    };
    document.addEventListener("keydown", view.onKey);
    document.addEventListener("fullscreenchange", view.onFullscreen);
    document.body.appendChild(root);
    document.body.classList.add("vv-open");
    requestAnimationFrame(() => root.classList.add("is-open"));

    const start = Math.min(Math.max(0, Number(startIndex) || 0), slides.length - 1);
    feed.scrollTop = slides[start].offsetTop;
    activate(start);
    view.observer = new IntersectionObserver(onIntersect, { root: feed, threshold: [0.6] });
    slides.forEach((slide) => view?.observer?.observe(slide));
    /** @type {HTMLElement | null} */ (root.querySelector("[data-vv-close]"))?.focus({ preventScroll: true });
  }

  /** Builds one slide: an empty media box (filled only while in view) and the caption. */
  function buildSlide(item, index) {
    const slide = document.createElement("section");
    slide.className = "vv-slide";
    slide.dataset.index = String(index);
    const media = document.createElement("div");
    media.className = "vv-media";
    const meta = document.createElement("div");
    meta.className = "vv-meta";
    if (item.title) {
      const heading = document.createElement("h3");
      heading.className = "vv-title";
      heading.textContent = item.title;
      meta.appendChild(heading);
    }
    const link = document.createElement("a");
    link.className = "vv-link";
    link.href = item.info.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = tr("فتح في صفحة جديدة", "Ouvrir dans un nouvel onglet");
    meta.appendChild(link);
    slide.append(media, meta);
    return slide;
  }

  /** Loads the playable media of one slide. A video the browser cannot play falls back to its link. */
  function mount(slide, item) {
    const media = /** @type {HTMLElement} */ (slide.querySelector(".vv-media"));
    if (media.childElementCount) return;
    if (item.info.kind === "youtube") {
      const frame = document.createElement("div");
      frame.className = "vv-frame";
      const player = document.createElement("iframe");
      player.src = `${item.info.embed}&autoplay=1&mute=1`;
      player.title = item.title || tr("فيديو", "Vidéo");
      player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      player.setAttribute("allowfullscreen", "");
      player.referrerPolicy = "strict-origin-when-cross-origin";
      frame.appendChild(player);
      media.appendChild(frame);
      return;
    }
    if (item.info.kind === "file") {
      const frame = document.createElement("div");
      frame.className = "vv-frame";
      const video = document.createElement("video");
      video.src = item.info.href;
      video.controls = true;
      video.playsInline = true;
      video.muted = true;
      video.defaultMuted = true;
      video.autoplay = true;
      video.preload = "auto";
      video.setAttribute("playsinline", "");
      video.setAttribute("muted", "");
      video.addEventListener("loadedmetadata", () => {
        frame.classList.add(video.videoWidth > video.videoHeight ? "vv-frame--wide" : "vv-frame--tall");
      });
      video.addEventListener("error", () => showFallback(media, item));
      frame.appendChild(video);
      media.appendChild(frame);
      video.play?.().catch(() => {});
      return;
    }
    showFallback(media, item);
  }

  function showFallback(media, item) {
    media.replaceChildren();
    const box = document.createElement("div");
    box.className = "vv-fallback";
    const text = document.createElement("p");
    text.textContent = tr("لا يمكن تشغيل هذا الفيديو هنا.", "Cette vidéo ne peut pas être lue ici.");
    const link = document.createElement("a");
    link.className = "vv-link";
    link.href = item.info.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = tr("فتح الفيديو", "Ouvrir la vidéo");
    box.append(text, link);
    media.appendChild(box);
  }

  /** Makes `index` the video in view: loads it, starts it, and removes every other one (stops their sound). */
  function activate(index) {
    if (!view || index < 0 || index >= view.slides.length) return;
    view.active = index;
    view.slides.forEach((slide, i) => {
      const on = i === index;
      slide.classList.toggle("is-active", on);
      if (on) mount(slide, view.items[i]);
      else /** @type {HTMLElement} */ (slide.querySelector(".vv-media")).replaceChildren();
    });
    const counter = view.root.querySelector(".vv-counter");
    if (counter) counter.textContent = `${index + 1} / ${view.slides.length}`;
  }

  function onIntersect(entries) {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.6) continue;
      const index = Number(/** @type {HTMLElement} */ (entry.target).dataset.index);
      if (view && index !== view.active) activate(index);
    }
  }

  /** Scrolls one video up or down. The observer then makes it the active one. */
  function step(delta) {
    if (!view) return;
    const target = Math.min(view.slides.length - 1, Math.max(0, view.active + delta));
    view.slides[target].scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  }

  function onKey(event) {
    if (event.key === "Escape") return closeVideoViewer();
    const delta =
      event.key === "ArrowDown" || event.key === "PageDown"
        ? 1
        : event.key === "ArrowUp" || event.key === "PageUp"
          ? -1
          : 0;
    if (!delta) return undefined;
    event.preventDefault();
    step(delta);
    return undefined;
  }

  function onClick(event) {
    const target = /** @type {HTMLElement} */ (event.target);
    if (target.closest("[data-vv-close]")) return closeVideoViewer();
    if (target.closest("[data-vv-full]")) return toggleFullscreen();
    const stepper = target.closest("[data-vv-step]");
    if (stepper) step(Number(stepper.getAttribute("data-vv-step")));
    return undefined;
  }

  function toggleFullscreen() {
    if (!view) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
      return;
    }
    const request = view.root.requestFullscreen?.bind(view.root);
    if (!request) {
      ctx.toast(tr("ملء الشاشة غير متاح في هذا المتصفح", "Plein écran indisponible dans ce navigateur"));
      return;
    }
    request().catch(() => ctx.toast(tr("تعذر فتح ملء الشاشة", "Impossible d’activer le plein écran")));
  }

  /** Closes the viewer: stops all media, leaves full screen, and gives focus back to the card. */
  function closeVideoViewer() {
    if (!view) return;
    const current = view;
    view = null;
    current.observer?.disconnect();
    document.removeEventListener("keydown", current.onKey);
    document.removeEventListener("fullscreenchange", current.onFullscreen);
    current.root.removeEventListener("click", onClick);
    current.root.querySelectorAll(".vv-media").forEach((media) => media.replaceChildren());
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    current.root.classList.remove("is-open");
    document.body.classList.remove("vv-open");
    const remove = () => current.root.remove();
    current.root.addEventListener("transitionend", remove, { once: true });
    setTimeout(remove, 350);
    if (current.opener && typeof current.opener.focus === "function") current.opener.focus({ preventScroll: true });
  }
}
