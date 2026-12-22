import { describe, expect, test } from "bun:test";

import { frameInfo, pickFrames, sheetFrames, sideThumbs } from "./photos";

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

  test("always includes the pick, in capture order", () => {
    const picked = roll.map((r, i) => ({ ...r, pick: i === 7 }));
    expect(ids(pickFrames(picked, 6))).toEqual([
      "p1",
      "p3",
      "p5",
      "p8",
      "p9",
      "p11",
    ]);
  });

  test("keeps the spread when the pick is left out as the lead photograph", () => {
    const picked = roll.map((r, i) => ({ ...r, pick: i === 7 }));
    expect(ids(pickFrames(picked, 3, ["p8"]))).toEqual(["p1", "p4", "p9"]);
  });

  test("skips rows without an image", () => {
    const rows = [row("a"), { image: undefined, pick: false }, row("b")];
    expect(ids(pickFrames(rows, 6))).toEqual(["a", "b"]);
  });
});

describe("sideThumbs", () => {
  test("takes covers first from the newest series, then fills from older ones", () => {
    const series = [
      {
        slug: "new",
        title: "New",
        photos: [row("n1"), row("n2", true), row("n3")],
      },
      { slug: "old", title: "Old", photos: [row("o1"), row("o2")] },
    ];
    expect(sideThumbs(series, 4).map((t) => `${t.slug}/${t.image.id}`)).toEqual(
      ["new/n2", "new/n1", "new/n3", "old/o1"],
    );
  });

  test("returns nothing without series or photos", () => {
    expect(sideThumbs([], 4)).toEqual([]);
    expect(
      sideThumbs([{ slug: "x", title: "X", photos: undefined }], 4),
    ).toEqual([]);
  });

  test("carries the series title, for alt text when a photo has none", () => {
    const series = [{ slug: "s", title: "Walks", photos: [row("a")] }];
    expect(sideThumbs(series, 4)[0].title).toBe("Walks");
  });
});

describe("sheetFrames", () => {
  const img = (id: string, width = 1600, height = 1067) => ({
    id,
    width,
    height,
  });
  const at = (id: string, taken_at: string | null) => ({
    image: img(id),
    taken_at,
  });
  const order = (rows: { image: { id: string } }[]) =>
    rows.map((r) => r.image.id);

  test("sorts by capture time when every frame has one", () => {
    const rows = [
      at("b", "2026-11-01T14:13:37"),
      at("a", "2026-11-01T13:19:07"),
      at("c", "2026-11-01T15:38:06+07:00"),
    ];
    expect(order(sheetFrames(rows))).toEqual(["a", "b", "c"]);
  });

  test("keeps the stored order when any frame lacks a capture time", () => {
    const rows = [
      at("b", "2026-11-01T14:13:37"),
      at("a", null),
      at("c", "2026-11-01T13:00:00"),
    ];
    expect(order(sheetFrames(rows))).toEqual(["b", "a", "c"]);
  });

  test("treats an unreadable capture time as missing", () => {
    const rows = [
      at("b", "2026-11-01T14:13:37"),
      at("a", "1 Nov 2026, 13:19 or so"),
    ];
    const frames = sheetFrames(rows);
    expect(order(frames)).toEqual(["b", "a"]);
    expect(frames[1].time).toBeUndefined();
  });

  test("numbers frames from 01 after ordering, with the time as HH:MM", () => {
    const rows = [
      at("b", "2026-11-01T14:13:37"),
      at("a", "2026-11-01T13:19:07"),
    ];
    expect(sheetFrames(rows).map((f) => [f.no, f.time])).toEqual([
      ["01", "13:19"],
      ["02", "14:13"],
    ]);
    expect(sheetFrames([at("x", null)])[0].time).toBeUndefined();
  });

  test("gives each frame its aspect ratio and marks panoramas", () => {
    const rows = [
      { image: img("l", 1600, 1067) },
      { image: img("p", 1067, 1600) },
      { image: img("w", 6192, 2635) },
      { image: { id: "unknown" } },
    ];
    const frames = sheetFrames(rows);
    expect(frames.map((f) => Number(f.aspect.toFixed(3)))).toEqual([
      1.5, 0.667, 2.35, 1.5,
    ]);
    expect(frames.map((f) => f.panorama)).toEqual([false, false, true, false]);
  });

  test("skips rows without an image", () => {
    const rows = [at("a", null), { image: undefined, taken_at: null }];
    expect(order(sheetFrames(rows))).toEqual(["a"]);
  });
});

describe("frameInfo", () => {
  const full = {
    caption: "Volunteers posing by windows",
    location: "Jakarta",
    taken_at: "2026-11-01T14:13:37",
    camera: "Nikon Z f",
    lens: "NIKKOR Z 40mm f/2",
    aperture: "f/2.8",
    shutter: "1/200 s",
    iso: 800,
    focal_length: "40 mm",
  };

  test("writes caption, place and time, gear and one exposure line", () => {
    expect(frameInfo(full)).toEqual({
      caption: "Volunteers posing by windows",
      place: ["Jakarta", "1 November 2026, 14:13"],
      gear: ["Nikon Z f, NIKKOR Z 40mm f/2", "f/2.8, 1/200 s, ISO 800, 40 mm"],
    });
  });

  test("omits anything empty without leaving separators", () => {
    expect(
      frameInfo({
        caption: "",
        location: null,
        taken_at: "2026-11-01T14:13:37",
        camera: null,
        lens: "GR IV LENS 18.3mm F2.8",
        aperture: "f/2.8",
        shutter: "",
        iso: null,
        focal_length: "18.3 mm",
      }),
    ).toEqual({
      caption: "",
      place: ["1 November 2026, 14:13"],
      gear: ["GR IV LENS 18.3mm F2.8", "f/2.8, 18.3 mm"],
    });
    expect(frameInfo({})).toEqual({ caption: "", place: [], gear: [] });
  });

  test("a capture date without a time gives the date alone", () => {
    expect(frameInfo({ taken_at: "2026-11-01" }).place).toEqual([
      "1 November 2026",
    ]);
  });
});

test("frameInfo leaves out a capture time it cannot read", () => {
  expect(
    frameInfo({ location: "Jakarta", taken_at: "1 Nov 2026" }).place,
  ).toEqual(["Jakarta"]);
});
