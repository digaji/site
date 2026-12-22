import { describe, expect, test } from "bun:test";
import ExifReader from "exifreader";

import { stripGps } from "./gps";

const u16 = (n: number) => [n >> 8, n & 0xff];
const u32 = (n: number) => [...u16(n >>> 16), ...u16(n & 0xffff)];
const text = (s: string) => [...new TextEncoder().encode(s)];

/** A big-endian TIFF block: Make, GPS position 6°S 106°E, then Copyright. */
function tiff(): number[] {
  const gpsAt = 8 + 2 + 3 * 12 + 4;
  const valuesAt = gpsAt + 2 + 4 * 12 + 4;
  const dms = (d: number) => [d, 1, 12, 1, 34, 1].flatMap(u32);
  return [
    ...text("MM"),
    ...u16(42),
    ...u32(8),
    ...u16(3),
    ...[...u16(0x010f), ...u16(2), ...u32(4), ...text("Cam\0")],
    ...[...u16(0x8825), ...u16(4), ...u32(1), ...u32(gpsAt)],
    ...[...u16(0x9999), ...u16(2), ...u32(4), ...text("End\0")],
    ...u32(0),
    ...u16(4),
    ...[...u16(1), ...u16(2), ...u32(2), ...text("S\0\0\0")],
    ...[...u16(2), ...u16(5), ...u32(3), ...u32(valuesAt)],
    ...[...u16(3), ...u16(2), ...u32(2), ...text("E\0\0\0")],
    ...[...u16(4), ...u16(5), ...u32(3), ...u32(valuesAt + 24)],
    ...u32(0),
    ...dms(6),
    ...dms(106),
  ];
}

const segment = (body: number[]) => [
  0xff,
  0xe1,
  ...u16(body.length + 2),
  ...body,
];
const plain = new Uint8Array(
  await Bun.file(
    new URL("./__fixtures__/no-exif.jpg", import.meta.url),
  ).arrayBuffer(),
);
const jpeg = (...segments: number[][]) =>
  new Uint8Array([...plain.slice(0, 2), ...segments.flat(), ...plain.slice(2)]);
const load = (b: Uint8Array) => ExifReader.load(b.slice().buffer);

describe("stripGps", () => {
  test("removes the EXIF position and keeps the other tags and the size", () => {
    const photo = jpeg(segment([...text("Exif\0\0"), ...tiff()]));
    expect(load(photo).GPSLatitude).toBeDefined();
    const size = photo.length;

    const clean = stripGps(photo);
    expect(clean.length).toBe(size);
    const tags = load(clean);
    expect(tags.GPSLatitude).toBeUndefined();
    expect(tags.GPSLongitude).toBeUndefined();
    expect(tags.Make?.description).toBe("Cam");
    // The coordinates themselves are gone, not just the pointer to them.
    const degrees = [6, 1, 12, 1, 34, 1].flatMap(u32);
    expect(Buffer.from(clean).includes(Buffer.from(degrees))).toBe(false);
    // The tag after the GPS one survives the removal.
    expect(Buffer.from(clean).includes("End\0")).toBe(true);
  });

  test("removes positions written as XMP attributes or elements", () => {
    const xmp =
      '<rdf:Description exif:GPSLatitude="6,12.5S" tiff:Make="Cam">' +
      "<exif:GPSLongitude>106,49.1E</exif:GPSLongitude></rdf:Description>";
    const photo = jpeg(segment(text(`http://ns.adobe.com/xap/1.0/\0${xmp}`)));
    const out = Buffer.from(stripGps(photo)).toString("latin1");
    expect(out).not.toContain("6,12.5S");
    expect(out).not.toContain("106,49.1E");
    expect(out).toContain('tiff:Make="Cam"');
    expect(out).toContain("</exif:GPSLongitude></rdf:Description>");
  });

  test("cleans every EXIF block, such as an embedded preview's", () => {
    const block = segment([...text("Exif\0\0"), ...tiff()]);
    const two = new Uint8Array([...jpeg(block), ...jpeg(block)]);
    const degrees = Buffer.from([106, 1, 12, 1, 34, 1].flatMap(u32));
    expect(Buffer.from(stripGps(two)).includes(degrees)).toBe(false);
  });

  test("leaves a file without a position byte for byte the same", async () => {
    for (const name of ["no-exif.jpg", "nikon-z-f.jpg", "ricoh-gr-iv.jpg"]) {
      const bytes = new Uint8Array(
        await Bun.file(
          new URL(`./__fixtures__/${name}`, import.meta.url),
        ).arrayBuffer(),
      );
      expect(stripGps(bytes.slice())).toEqual(bytes);
    }
  });

  test("does not throw on a cut or malformed block", () => {
    const photo = jpeg(segment([...text("Exif\0\0"), ...tiff()]));
    for (let end = 0; end < photo.length; end += 3)
      expect(() => stripGps(photo.slice(0, end))).not.toThrow();
  });
});
