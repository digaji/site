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
  test("covers 3x displays without sending every image at full resolution", () => {
    expect(srcWidths(360, 4000)).toEqual([240, 360, 480, 640, 800, 960, 1200]);
    expect(srcWidths(420, 4000).at(-1)).toBe(1440);
    expect(srcWidths(1600, 6000).at(-1)).toBe(3840);
  });

  test("uses the full original when smaller than the next step", () => {
    expect(srcWidths(360, 805)).toEqual([240, 360, 480, 640, 800, 805]);
    expect(srcWidths(128, 100)).toEqual([100]);
    expect(srcWidths(360, 800).filter((w) => w === 800)).toHaveLength(1);
  });

  test("takes the ladder when the original width is unknown", () => {
    expect(srcWidths(360)).toEqual(srcWidths(360, 4000));
  });
});
