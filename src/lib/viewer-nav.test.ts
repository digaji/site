import { describe, expect, test } from "bun:test";

import { keyTarget, viewerHistory } from "./viewer-nav";

describe("keyTarget", () => {
  test("moves with the arrows, wrapping at the ends", () => {
    expect(keyTarget("ArrowRight", 11, 12)).toBe(0);
    expect(keyTarget("ArrowLeft", 0, 12)).toBe(11);
    expect(keyTarget("ArrowRight", 3, 12)).toBe(4);
  });
  test("Home and End go to the first and last photo", () => {
    expect(keyTarget("Home", 5, 12)).toBe(0);
    expect(keyTarget("End", 5, 12)).toBe(11);
  });
  test("ignores other keys", () => {
    expect(keyTarget("a", 5, 12)).toBeUndefined();
  });
});

/** Browser history on one page, with a viewer that opens and closes. */
function page() {
  const entries: unknown[] = [null];
  let at = 0;
  let shown: number | undefined;
  const history = {
    get state() {
      return entries[at];
    },
    pushState(state: unknown) {
      entries.splice(++at, Infinity, state);
    },
    replaceState(state: unknown) {
      entries[at] = state;
    },
    back() {
      go(-1);
    },
  };
  const nav = viewerHistory(history, {
    open: (i) => (shown = i),
    close: () => {
      if (shown === undefined) return;
      shown = undefined;
      nav.closed();
    },
  });
  const go = (by: number) => {
    at += by;
    nav.popped();
  };
  return {
    nav,
    go,
    /** Escape or the Close button. */
    dismiss() {
      shown = undefined;
      nav.closed();
    },
    get shown() {
      return shown;
    },
    get at() {
      return at;
    },
    get length() {
      return entries.length;
    },
  };
}

describe("viewerHistory", () => {
  test("Back closes the photo and stays on the page", () => {
    const p = page();
    p.nav.opened(2);
    expect(p.at).toBe(1);
    p.go(-1);
    expect(p.shown).toBeUndefined();
    expect(p.at).toBe(0);
  });

  test("closing another way leaves no extra step to go back through", () => {
    const p = page();
    p.nav.opened(2);
    p.dismiss();
    expect(p.at).toBe(0);
  });

  test("moving between photos adds no steps", () => {
    const p = page();
    p.nav.opened(2);
    p.nav.moved(3);
    p.nav.moved(4);
    expect(p.length).toBe(2);
  });

  test("Forward opens the last photo seen again", () => {
    const p = page();
    p.nav.opened(2);
    p.nav.moved(4);
    p.go(-1);
    p.go(1);
    expect(p.shown).toBe(4);
  });

  test("a reload with a photo open opens it again", () => {
    let shown: number | undefined;
    const nav = viewerHistory(
      {
        state: { viewer: 3 },
        pushState() {},
        replaceState() {},
        back() {},
      },
      { open: (i) => (shown = i), close: () => {} },
    );
    nav.popped();
    expect(shown).toBe(3);
  });
});
