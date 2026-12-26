// The photo viewer on a series page: a modal <dialog> opened from any frame.
// The URL never changes; Back closes the photo (src/lib/viewer-nav.ts).
// Frames are links to the large image, so without this script they simply
// open it.

import { fittedWidth } from "@/lib/viewer-fit";
import { keyTarget, viewerHistory } from "@/lib/viewer-nav";

export interface ViewerPhoto {
  src: string;
  srcset?: string;
  width: number;
  height: number;
  alt: string;
  color?: string;
  caption: string;
  /** The series' picked frame. */
  pick?: boolean;
  place: string[];
  gear: string[];
}

const dlg = document.querySelector<HTMLDialogElement>("#viewer");
const data = document.querySelector("#viewer-data");

if (dlg && data) {
  const photos: ViewerPhoto[] = JSON.parse(data.textContent ?? "[]");
  const $ = <T extends HTMLElement>(sel: string) => dlg.querySelector<T>(sel)!;
  const stage = $("[data-stage]");
  const img = $<HTMLImageElement>("[data-img]");
  const overview = $<HTMLImageElement>("[data-overview]");
  const finder = $(".finder");
  const visible = $("[data-window]");
  const zoom = $<HTMLButtonElement>("[data-zoom]");
  const info = $("[data-info]");
  const prev = $("[data-prev]");
  const head = $("[data-head]");
  const count = $("[data-count]");
  const pick = $("[data-pick]");
  const caption = $("[data-caption]");
  const place = $("[data-place]");
  const gear = $("[data-gear]");
  // The same condition as the rail layout in Viewer.astro
  const sideArrows = matchMedia(
    "(min-width: 1024px), (min-width: 640px) and (max-height: 540px)",
  );
  // A phone held sideways: the photo alone, its details hidden (Viewer.astro)
  const short = matchMedia("(min-width: 640px) and (max-height: 540px)");
  let index = 0;
  // The space the photo on screen was given; the next one gets about the same.
  let room = { width: 0, height: 0 };

  // Keep the fitted rectangle in the layout. Its native scroll area lets
  // a trackpad pan the enlarged image without moving the caption or controls.
  const resetZoom = () => {
    stage.removeAttribute("data-zoomed");
    stage.style.removeProperty("width");
    stage.style.removeProperty("height");
    zoom.ariaLabel = "Zoom in";
  };

  // Size the photo to the room the details and controls leave, and set the
  // details under it: from its left edge, as wide as it is.
  const fit = () => {
    if (!dlg.open) return;
    resetZoom();
    const p = photos[index];
    const ratio = p.width / p.height;
    const sw = stage.clientWidth;
    const size = (w: number) => {
      img.style.width = `${w}px`;
      img.style.height = `${w / ratio}px`;
      img.sizes = `${Math.ceil(w)}px`;
      zoom.disabled = p.width <= w;
    };
    if (short.matches) {
      room = { width: sw, height: dlg.clientHeight - 32 };
      size(fittedWidth(p, room));
      return;
    }
    // Kept clear: a margin above and below with the arrows at the sides, or
    // the row of controls along the bottom.
    const keep = sideArrows.matches ? 40 : prev.offsetHeight + 40;
    // The details' columns follow the photo's width, and their height sets
    // the photo's, so this settles over a few passes.
    let w = 0;
    for (let pass = 0; pass < 3; pass++) {
      const height = dlg.clientHeight - info.offsetHeight - keep;
      room = { width: sw, height: Math.max(96, height) };
      w = fittedWidth(p, room);
      info.dataset.cols = w >= 900 ? "3" : w >= 480 ? "2" : "1";
      info.style.setProperty("--info-x", `${(sw - w) / 2}px`);
    }
    size(w);
  };

  const updateFinder = () => {
    if (!stage.hasAttribute("data-zoomed")) return;
    const {
      scrollLeft,
      scrollTop,
      scrollWidth,
      scrollHeight,
      clientWidth,
      clientHeight,
    } = stage;
    visible.style.width = `${(100 * clientWidth) / scrollWidth}%`;
    visible.style.height = `${(100 * clientHeight) / scrollHeight}%`;
    visible.style.left = `${(100 * scrollLeft) / scrollWidth}%`;
    visible.style.top = `${(100 * scrollTop) / scrollHeight}%`;
  };
  stage.addEventListener("scroll", updateFinder);

  const toggleZoom = (x = 0.5, y = 0.5) => {
    if ((window.visualViewport?.scale ?? 1) > 1.01) return;
    if (stage.hasAttribute("data-zoomed")) return fit();
    const { width, height } = img.getBoundingClientRect();
    const scale = Math.min(2, photos[index].width / width);
    if (scale <= 1) return;
    // Reuse the fitted rendition, even when zoom requests a larger source.
    overview.src = img.currentSrc || img.src;
    const fraction = Math.min(0.23, 156 / Math.max(width, height));
    finder.style.width = `${width * fraction}px`;
    finder.style.height = `${height * fraction}px`;
    stage.style.width = `${width}px`;
    stage.style.height = `${height}px`;
    stage.setAttribute("data-zoomed", "");
    img.style.width = `${width * scale}px`;
    img.style.height = `${height * scale}px`;
    img.sizes = `${Math.ceil(width * scale)}px`;
    // Center the selected detail. Native scrolling clamps at the image edges.
    stage.scrollTo(width * (x * scale - 0.5), height * (y * scale - 0.5));
    updateFinder();
    zoom.ariaLabel = "Zoom out";
  };

  let dragged = false;
  zoom.addEventListener("click", (e) => {
    if (e.detail === 0) return toggleZoom();
    if (dragged) return;
    const rect = img.getBoundingClientRect();
    toggleZoom(
      (e.clientX - rect.left) / rect.width,
      (e.clientY - rect.top) / rect.height,
    );
  });
  img.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (
      e.pointerType !== "mouse" ||
      e.button !== 0 ||
      !stage.hasAttribute("data-zoomed")
    )
      return;
    img.setPointerCapture(e.pointerId);
    const { scrollLeft, scrollTop } = stage;
    img.onpointermove = (move) => {
      const dx = move.clientX - e.clientX;
      const dy = move.clientY - e.clientY;
      if (!dragged && Math.hypot(dx, dy) < 4) return;
      dragged = true;
      stage.scrollTo(scrollLeft - dx, scrollTop - dy);
    };
  });
  img.addEventListener("lostpointercapture", () => {
    img.onpointermove = null;
  });

  const lines = (el: HTMLElement, text: string[]) => {
    el.replaceChildren(
      ...text.flatMap((t, i) => (i ? [document.createElement("br"), t] : [t])),
    );
    el.hidden = text.length === 0;
  };

  const preload = (p: ViewerPhoto) => {
    const pre = new Image();
    pre.sizes = `${Math.ceil(fittedWidth(p, room))}px`;
    if (p.srcset) pre.srcset = p.srcset;
    pre.src = p.src;
  };

  const show = (i: number) => {
    index = (i + photos.length) % photos.length;
    const p = photos[index];
    img.removeAttribute("srcset");
    img.src = "";
    img.width = p.width;
    img.height = p.height;
    img.alt = p.alt;
    img.style.backgroundColor = p.color ?? "";
    count.textContent = `${index + 1} of ${photos.length}`;
    pick.hidden = !p.pick;
    head.hidden = !p.caption && !p.pick;
    caption.textContent = p.caption;
    caption.hidden = !p.caption;
    lines(place, p.place);
    lines(gear, p.gear);
    // After the details are in: their height sets the photo's on phones.
    fit();
    if (p.srcset) img.srcset = p.srcset;
    img.src = p.src;
    dlg.setAttribute("aria-label", p.caption || p.alt || count.textContent);
    if (photos.length > 1) {
      preload(photos[(index + 1) % photos.length]);
      preload(photos[(index - 1 + photos.length) % photos.length]);
    }
  };

  const frames = [
    ...document.querySelectorAll<HTMLAnchorElement>("a[data-viewer-index]"),
  ];
  const open = (i: number) => {
    if (!dlg.open) dlg.showModal();
    show(i);
    // The dialog itself takes focus: arrows work at once, Tab reaches
    // Previous, the photo, Next and Close.
    dlg.focus();
  };
  const nav = viewerHistory(history, { open, close: () => dlg.close() });
  const move = (i: number) => {
    show(i);
    nav.moved(index);
  };
  frames.forEach((a, i) =>
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      nav.opened(i);
      open(i);
    }),
  );
  window.addEventListener("popstate", nav.popped);

  prev.addEventListener("click", () => move(index - 1));
  $("[data-next]").addEventListener("click", () => move(index + 1));
  $("[data-close]").addEventListener("click", () => dlg.close());
  img.addEventListener("load", () => (img.style.backgroundColor = ""));
  dlg.addEventListener("close", () => {
    nav.closed();
    frames[index]?.focus();
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = keyTarget(e.key, index, photos.length);
    if (target === undefined) return;
    e.preventDefault();
    move(target);
  });
  window.addEventListener("resize", fit);

  let x0: number | null = null;
  let y0 = 0;
  dlg.addEventListener(
    "touchstart",
    (e) => {
      // One finger swipes; two are a pinch.
      x0 = e.touches.length === 1 ? e.touches[0].clientX : null;
      y0 = e.touches[0].clientY;
    },
    { passive: true },
  );
  dlg.addEventListener("touchend", (e) => {
    // Zoomed in, a drag looks around the photo.
    if (
      x0 === null ||
      stage.hasAttribute("data-zoomed") ||
      (window.visualViewport?.scale ?? 1) > 1.01
    )
      return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy))
      move(index + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  // Reloaded with a photo open
  nav.popped();
}
