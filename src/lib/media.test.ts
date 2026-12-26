import { describe, expect, test } from "bun:test";

import { blockImage, mediaPath, renditionLimit, srcWidths } from "./media";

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

describe("renditionLimit", () => {
  test("is the original width for a photo within 3840px", () => {
    expect(renditionLimit({ width: 3000, height: 2000 })).toBe(3000);
  });

  test("keeps the longer side within 3840px", () => {
    expect(renditionLimit({ width: 6000, height: 4000 })).toBe(3840);
    expect(renditionLimit({ width: 4000, height: 6000 })).toBe(2560);
  });

  test("keeps every tall rendition under EmDash's 4000px limit", () => {
    const image = { width: 4000, height: 6000 };
    const heights = srcWidths(1600, renditionLimit(image)).map((w) => w * 1.5);
    expect(Math.max(...heights)).toBeLessThanOrEqual(4000);
  });

  test("is unlimited when the size is unknown", () => {
    expect(renditionLimit({})).toBe(Infinity);
    expect(renditionLimit({ width: 3000 })).toBe(3000);
  });
});

describe("blockImage", () => {
  test("reads the media value of a portable text image", () => {
    const asset = { _ref: "01A", url: "/a.jpg", provider: "local" };
    expect(
      blockImage({ asset, alt: "Kota Tua", width: 3, height: 2 }),
    ).toMatchObject({
      id: "01A",
      src: "/a.jpg",
      provider: "local",
      alt: "Kota Tua",
      width: 3,
      height: 2,
    });
  });

  test("is undefined for a block without a file", () => {
    expect(blockImage({ alt: "Kota Tua" })).toBeUndefined();
  });
});
