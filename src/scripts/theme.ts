// The theme button in the header. The choice is kept in localStorage and put
// on <html data-theme>; an inline script in the head applies it before the
// first paint (see Base.astro).
import { nextTheme, storedTheme, type Theme } from "@/lib/theme";

const root = document.documentElement;
const button = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
const system = matchMedia("(prefers-color-scheme: dark)");

const current = (): Theme =>
  storedTheme(root.dataset.theme ?? null) ??
  (system.matches ? "dark" : "light");

// The button says what a press does; the browser's own UI follows the page.
const sync = () => {
  const theme = current();
  const label = `Switch to ${nextTheme(theme)} theme`;
  button?.setAttribute("aria-label", label);
  button?.setAttribute("title", label);
  const color = getComputedStyle(document.body).backgroundColor;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]'))
    meta.setAttribute("content", color);
};

if (button) {
  button.hidden = false;
  button.addEventListener("click", () => {
    const theme = nextTheme(current());
    root.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Storage blocked: the choice lasts for this page only.
    }
    sync();
  });
  system.addEventListener("change", sync);
  sync();
}
