// Writes the synthetic JPEG fixtures in src/lib/__fixtures__/ used by the EXIF tests.
// Run: bun scripts/make-exif-fixtures.ts (needs ImageMagick's `magick`).
import { $ } from "bun";

type Value = string | number | [number, number];
type Entry = [tag: number, value: Value];

const dir = new URL("../src/lib/__fixtures__/", import.meta.url).pathname;

const ricoh = {
  ifd0: [
    [0x010f, "RICOH IMAGING COMPANY, LTD."],
    [0x0110, "RICOH GR IV"],
  ],
  exif: [
    [0x829a, [1, 200]], // ExposureTime
    [0x829d, [28, 10]], // FNumber
    [0x8827, 200], // ISO
    [0x9003, "2026:11:01 15:57:12"], // DateTimeOriginal
    [0x920a, [183, 10]], // FocalLength
    [0xa434, "GR IV LENS 18.3mm F2.8"], // LensModel
  ],
} satisfies { ifd0: Entry[]; exif: Entry[] };

const nikon = {
  ifd0: [
    [0x010f, "NIKON CORPORATION"],
    [0x0110, "NIKON Z f"],
  ],
  exif: [
    [0x829a, [2, 1]],
    [0x829d, [20, 10]],
    [0x8827, 6400],
    [0x9003, "2026:11:01 13:26:34"],
    [0x9011, "+07:00"], // OffsetTimeOriginal
    [0x920a, [400, 10]],
    [0xa434, "NIKKOR Z 40mm f/2"],
  ],
} satisfies { ifd0: Entry[]; exif: Entry[] };

// One big-endian IFD at `offset` (from the TIFF header), with out-of-line values after it.
function ifd(entries: Entry[], offset: number): Uint8Array {
  const size = 2 + entries.length * 12 + 4;
  const extra: number[] = [];
  const head = new DataView(new ArrayBuffer(size));
  head.setUint16(0, entries.length);
  entries.forEach(([tag, value], i) => {
    const at = 2 + i * 12;
    head.setUint16(at, tag);
    if (typeof value === "string") {
      const bytes = [...new TextEncoder().encode(value), 0];
      head.setUint16(at + 2, 2);
      head.setUint32(at + 4, bytes.length);
      if (bytes.length <= 4)
        bytes.forEach((b, j) => head.setUint8(at + 8 + j, b));
      else {
        head.setUint32(at + 8, offset + size + extra.length);
        extra.push(...bytes);
      }
    } else if (typeof value === "number") {
      head.setUint16(at + 2, tag === 0x8769 ? 4 : 3);
      head.setUint32(at + 4, 1);
      if (tag === 0x8769) head.setUint32(at + 8, value);
      else head.setUint16(at + 8, value);
    } else {
      head.setUint16(at + 2, 5);
      head.setUint32(at + 4, 1);
      head.setUint32(at + 8, offset + size + extra.length);
      const r = new DataView(new ArrayBuffer(8));
      r.setUint32(0, value[0]);
      r.setUint32(4, value[1]);
      extra.push(...new Uint8Array(r.buffer));
    }
  });
  return new Uint8Array([...new Uint8Array(head.buffer), ...extra]);
}

function app1({ ifd0, exif }: { ifd0: Entry[]; exif: Entry[] }): Uint8Array {
  const ifd0Size = ifd([...ifd0, [0x8769, 0]], 8).length;
  const first = ifd([...ifd0, [0x8769, 8 + ifd0Size]], 8);
  const tiff = [
    0x4d,
    0x4d,
    0,
    42,
    0,
    0,
    0,
    8,
    ...first,
    ...ifd(exif, 8 + first.length),
  ];
  const body = [...new TextEncoder().encode("Exif\0\0"), ...tiff];
  const length = body.length + 2;
  return new Uint8Array([0xff, 0xe1, length >> 8, length & 0xff, ...body]);
}

const grey = await $`magick -size 8x8 xc:gray50 -strip jpg:-`.arrayBuffer();
const plain = new Uint8Array(grey);
await Bun.write(`${dir}no-exif.jpg`, plain);
for (const [name, tags] of [
  ["ricoh-gr-iv.jpg", ricoh],
  ["nikon-z-f.jpg", nikon],
] as const) {
  // SOI, then APP1, then the rest of the plain JPEG.
  await Bun.write(
    `${dir}${name}`,
    new Uint8Array([...plain.slice(0, 2), ...app1(tags), ...plain.slice(2)]),
  );
}
