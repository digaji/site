import { describe, expect, test } from "bun:test";

import { mediaPath } from "./media";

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
