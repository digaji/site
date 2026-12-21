// The photo viewer on a series page: a modal <dialog> opened from any frame.
// The URL never changes. Frames are links to the large image, so without
// this script they simply open it.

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
  const info = $("[data-info]");
  const prev = $("[data-prev]");
  const head = $("[data-head]");
  const count = $("[data-count]");
  const pick = $("[data-pick]");
  const caption = $("[data-caption]");
  const place = $("[data-place]");
  const gear = $("[data-gear]");
  // The same condition as the rail layout in Viewer.astro
  const wideLayout = matchMedia(
    "(min-width: 1024px), (min-width: 640px) and (max-height: 540px)",
  );
  let index = 0;
  let opener: HTMLElement | null = null;

  // Size the photo to fit the stage, and hang the info block from the
  // photo's left edge, kept inside the viewport.
  const fit = () => {
    if (!dlg.open) return;
    const p = photos[index];
    const ratio = p.width / p.height;
    const sw = stage.clientWidth;
    // Narrow screens: whatever height the details and controls leave. The
    // details go in one column under a slim photo, which changes their
    // height, so that case is measured again.
    const width = () =>
      Math.min(
        sw,
        ratio *
          (wideLayout.matches
            ? stage.clientHeight
            : Math.max(
                96,
                dlg.clientHeight - info.offsetHeight - prev.offsetHeight - 24,
              )),
      );
    let w = width();
    const slim = !wideLayout.matches && w < 480;
    info.toggleAttribute("data-slim", slim);
    w = width();
    img.style.width = `${w}px`;
    img.style.height = `${w / ratio}px`;
    img.sizes = `${Math.ceil(w)}px`;
    // The details hang from the photo's left edge.
    let x = (sw - w) / 2;
    if (wideLayout.matches) {
      const cols = getComputedStyle(info).gridTemplateColumns.split(" ");
      const need =
        cols.reduce((t, c) => t + parseFloat(c), 0) +
        (parseFloat(getComputedStyle(info).columnGap) || 0) * (cols.length - 1);
      x = Math.max(0, Math.min((sw - w) / 2, sw - need));
    }
    info.style.setProperty("--info-x", `${x}px`);
  };

  const lines = (el: HTMLElement, text: string[]) => {
    el.replaceChildren(
      ...text.flatMap((t, i) => (i ? [document.createElement("br"), t] : [t])),
    );
    el.hidden = text.length === 0;
  };

  const preload = (p: ViewerPhoto) => {
    const pre = new Image();
    pre.sizes = img.sizes;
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

  document
    .querySelectorAll<HTMLAnchorElement>("a[data-viewer-index]")
    .forEach((a) =>
      a.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        opener = a;
        dlg.showModal();
        show(Number(a.dataset.viewerIndex));
        // The dialog itself takes focus: arrows work at once, Tab reaches
        // Previous, Next and Close.
        dlg.focus();
      }),
    );

  prev.addEventListener("click", () => show(index - 1));
  $("[data-next]").addEventListener("click", () => show(index + 1));
  $("[data-close]").addEventListener("click", () => dlg.close());
  img.addEventListener("load", () => (img.style.backgroundColor = ""));
  dlg.addEventListener("close", () => opener?.focus());
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(index - 1);
    else if (e.key === "ArrowRight") show(index + 1);
    else return;
    e.preventDefault();
  });
  window.addEventListener("resize", fit);

  let x0: number | null = null;
  let y0 = 0;
  dlg.addEventListener(
    "touchstart",
    (e) => {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
    },
    { passive: true },
  );
  dlg.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy))
      show(index + (dx < 0 ? 1 : -1));
    x0 = null;
  });
}
