import { describe, expect, mock, test } from "bun:test";

import { fillExif } from "./fill-exif";

const ricoh = new Uint8Array(
  await Bun.file(
    new URL("./__fixtures__/ricoh-gr-iv.jpg", import.meta.url),
  ).arrayBuffer(),
);
const read = mock(async (id: string) => {
  if (id === "ricoh") return ricoh;
  throw new Error(`no media ${id}`);
});

describe("fillExif", () => {
  test("fills empty EXIF fields from the row's image", async () => {
    const rows = [
      { image: { id: "ricoh" }, caption: "", location: null, pick: true },
    ];
    expect(await fillExif(rows, read)).toEqual([
      {
        image: { id: "ricoh" },
        caption: "",
        location: null,
        pick: true,
        taken_at: "2026-11-01T15:57:12",
        camera: "Ricoh GR IV",
        lens: "GR IV LENS 18.3mm F2.8",
        aperture: "f/2.8",
        shutter: "1/200 s",
        iso: 200,
        focal_length: "18.3 mm",
      },
    ]);
  });

  test("keeps values the editor typed", async () => {
    const [row] = await fillExif(
      [
        {
          image: { id: "ricoh" },
          camera: "GR",
          iso: 100,
          lens: "",
          shutter: null,
        },
      ],
      read,
    );
    expect(row).toMatchObject({
      camera: "GR",
      iso: 100,
      lens: "GR IV LENS 18.3mm F2.8",
      shutter: "1/200 s",
    });
  });

  test("does not read bytes when every EXIF field is filled or there is no image", async () => {
    read.mockClear();
    const full = {
      image: { id: "ricoh" },
      taken_at: "x",
      camera: "x",
      lens: "x",
      aperture: "x",
      shutter: "x",
      iso: 1,
      focal_length: "x",
    };
    const rows = [full, { caption: "no image" }, { image: null }];
    expect(await fillExif(rows, read)).toEqual(rows);
    expect(read).not.toHaveBeenCalled();
  });

  test("leaves a row unchanged when its image cannot be read, and fills the others", async () => {
    const rows = await fillExif(
      [{ image: { id: "missing" } }, { image: { id: "ricoh" } }],
      read,
    );
    expect(rows[0]).toEqual({ image: { id: "missing" } });
    expect(rows[1]?.camera).toBe("Ricoh GR IV");
  });

  test("does not add fields the file lacks", async () => {
    const plain = new Uint8Array(
      await Bun.file(
        new URL("./__fixtures__/no-exif.jpg", import.meta.url),
      ).arrayBuffer(),
    );
    expect(
      await fillExif([{ image: { id: "p" }, lens: "" }], async () => plain),
    ).toEqual([{ image: { id: "p" }, lens: "" }]);
  });

  test("reads one image at a time, so a large series never holds every file at once", async () => {
    let open = 0;
    let most = 0;
    const slow = async () => {
      most = Math.max(most, ++open);
      await Bun.sleep(5);
      open--;
      return ricoh;
    };
    const rows = ["a", "b", "c"].map((id) => ({ image: { id } }));
    const filled = await fillExif(rows, slow);
    expect(most).toBe(1);
    expect(filled.map((r) => r.camera)).toEqual([
      "Ricoh GR IV",
      "Ricoh GR IV",
      "Ricoh GR IV",
    ]);
  });
});
