import { describe, expect, test } from "bun:test";

import { pickFrames, sideThumbs } from "./photos";

const row = (id: string, pick = false) => ({ image: { id }, pick });
const ids = (rows: { image: { id: string } }[]) => rows.map((r) => r.image.id);

describe("pickFrames", () => {
  const roll = Array.from({ length: 12 }, (_, i) => row(`p${i + 1}`));

  test("spreads n frames evenly across the roll in capture order", () => {
    expect(ids(pickFrames(roll, 6))).toEqual([
      "p1",
      "p3",
      "p5",
      "p7",
      "p9",
      "p11",
    ]);
  });

  test("returns every frame when the roll is short", () => {
    expect(ids(pickFrames(roll.slice(0, 3), 6))).toEqual(["p1", "p2", "p3"]);
  });

  test("leaves out excluded images, such as the lead photograph", () => {
    expect(ids(pickFrames(roll.slice(0, 4), 6, ["p2"]))).toEqual([
      "p1",
      "p3",
      "p4",
    ]);
  });

  test("skips rows without an image", () => {
    const rows = [row("a"), { image: undefined, pick: false }, row("b")];
    expect(ids(pickFrames(rows, 6))).toEqual(["a", "b"]);
  });
});

describe("sideThumbs", () => {
  test("takes covers first from the newest series, then fills from older ones", () => {
    const series = [
      { slug: "new", photos: [row("n1"), row("n2", true), row("n3")] },
      { slug: "old", photos: [row("o1"), row("o2")] },
    ];
    expect(sideThumbs(series, 4).map((t) => `${t.slug}/${t.image.id}`)).toEqual(
      ["new/n2", "new/n1", "new/n3", "old/o1"],
    );
  });

  test("returns nothing without series or photos", () => {
    expect(sideThumbs([], 4)).toEqual([]);
    expect(sideThumbs([{ slug: "x", photos: undefined }], 4)).toEqual([]);
  });
});
