import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";

import { readExif } from "./exif";

const fixture = async (name: string) =>
  new Uint8Array(
    await Bun.file(
      new URL(`./__fixtures__/${name}`, import.meta.url),
    ).arrayBuffer(),
  );

const empty = {
  taken_at: null,
  camera: null,
  lens: null,
  aperture: null,
  shutter: null,
  iso: null,
  focal_length: null,
};

describe("readExif", () => {
  test("reads a Ricoh GR IV file", async () => {
    expect(readExif(await fixture("ricoh-gr-iv.jpg"))).toEqual({
      taken_at: "2026-11-01T15:57:12",
      camera: "Ricoh GR IV",
      lens: "GR IV LENS 18.3mm F2.8",
      aperture: "f/2.8",
      shutter: "1/200 s",
      iso: 200,
      focal_length: "18.3 mm",
    });
  });

  test("reads a Nikon Z f file, keeping the time offset and a long exposure", async () => {
    expect(readExif(await fixture("nikon-z-f.jpg"))).toEqual({
      taken_at: "2026-11-01T13:26:34+07:00",
      camera: "Nikon Z f",
      lens: "NIKKOR Z 40mm f/2",
      aperture: "f/2",
      shutter: "2 s",
      iso: 6400,
      focal_length: "40 mm",
    });
  });

  test("accepts an ArrayBuffer", async () => {
    const bytes = await fixture("ricoh-gr-iv.jpg");
    expect(readExif(bytes.buffer as ArrayBuffer).camera).toBe("Ricoh GR IV");
  });

  test("returns nulls for a JPEG without EXIF", async () => {
    expect(readExif(await fixture("no-exif.jpg"))).toEqual(empty);
  });

  test("reads only the leading 64 KB of a larger file", async () => {
    const bytes = await fixture("nikon-z-f.jpg");
    const large = new Uint8Array(512 * 1024);
    large.set(bytes);
    expect(readExif(large.slice(0, 64 * 1024)).lens).toBe("NIKKOR Z 40mm f/2");
  });

  test("does not throw on a buffer cut inside the EXIF block", async () => {
    const bytes = await fixture("ricoh-gr-iv.jpg");
    expect(() => readExif(bytes.slice(0, 40))).not.toThrow();
  });

  test("returns nulls for a non-JPEG buffer", () => {
    expect(readExif(new TextEncoder().encode("not an image"))).toEqual(empty);
    expect(readExif(new Uint8Array())).toEqual(empty);
  });
});

// Local only: the owner's originals and their expected values are git-ignored.
const photos = new URL("../../.fixtures/photos/", import.meta.url).pathname;
const expected = new URL("../../mockups/shared/photos.json", import.meta.url)
  .pathname;

test.skipIf(!existsSync(photos) || !existsSync(expected))(
  "matches camera, lens and time for the local originals",
  async () => {
    const list: {
      original: string;
      takenAt: string;
      camera: string;
      lens: string;
    }[] = await Bun.file(expected).json();
    for (const photo of list) {
      const exif = readExif(
        new Uint8Array(
          await Bun.file(photos + photo.original)
            .slice(0, 256 * 1024)
            .arrayBuffer(),
        ),
      );
      // photos.json records wall-clock time without the offset.
      expect({ ...exif, taken_at: exif.taken_at?.slice(0, 19) }).toMatchObject({
        taken_at: photo.takenAt,
        camera: photo.camera,
        lens: photo.lens,
      });
    }
  },
);
