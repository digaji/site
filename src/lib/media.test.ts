import { describe, expect, test } from "bun:test";

import { mediaPath, srcWidths } from "./media";

describe("mediaPath", () => {
  test("serves local media by storage key", () => {
    expect(mediaPath({ id: "01A", meta: { storageKey: "01B.jpg" } })).toBe(
      "/_emdash/api/media/file/01B.jpg",
    );
  });

  test("falls back to the media id, and prefers a stored src", () => {
    expect(mediaPath({ id: "01A" })).toBe("/_emdash/api/media/file/01A");
    expect(mediaPath({ id: "01A", src: "https://cdn.example/x.jpg" })).toBe(
      "https://cdn.example/x.jpg",
    );
  });
});

describe("srcWidths", () => {
  test("goes up the ladder to the first width that covers 2x", () => {
    expect(srcWidths(360, 4000)).toEqual([240, 480, 960]);
    expect(srcWidths(240, 4000)).toEqual([240, 480]);
    expect(srcWidths(1600, 6000)).toEqual([240, 480, 960, 1600, 2400]);
  });

  test("never goes above the original", () => {
    expect(srcWidths(360, 800)).toEqual([240, 480]);
    expect(srcWidths(128, 100)).toEqual([100]);
  });

  test("takes the ladder when the original width is unknown", () => {
    expect(srcWidths(360)).toEqual([240, 480, 960]);
  });
});
