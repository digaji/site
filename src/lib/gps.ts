// Removes the GPS position from a photo's metadata. Uploaded originals are
// public, and a phone photo can hold the coordinates of someone's home.

const GPS_IFD = 0x8825;
// Bytes per value for each TIFF type, 1 to 13.
const SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4];

/** The end of a TIFF directory's entries, or undefined if it isn't one. */
function entriesEnd(view: DataView, at: number, little: boolean) {
  if (at < 8 || at + 2 > view.byteLength) return;
  const count = view.getUint16(at, little);
  const end = at + 2 + count * 12;
  if (count === 0 || count > 512 || end + 4 > view.byteLength) return;
  for (let e = at + 2; e < end; e += 12) {
    const type = view.getUint16(e + 2, little);
    if (type < 1 || type > 13) return;
  }
  return end;
}

/** Blanks the GPS directory of the TIFF block at `start`, and its entry. */
function cleanTiff(bytes: Uint8Array, start: number, little: boolean) {
  const view = new DataView(bytes.buffer, bytes.byteOffset + start);
  const block = bytes.subarray(start);
  if (view.byteLength < 8) return;
  const root = view.getUint32(4, little);
  const end = entriesEnd(view, root, little);
  if (!end) return;
  for (let entry = root + 2; entry < end; entry += 12) {
    if (view.getUint16(entry, little) !== GPS_IFD) continue;
    const gps = view.getUint32(entry + 8, little);
    const gpsEnd = entriesEnd(view, gps, little);
    if (gpsEnd) {
      for (let e = gps + 2; e < gpsEnd; e += 12) {
        const size =
          SIZES[view.getUint16(e + 2, little)] * view.getUint32(e + 4, little);
        const at = view.getUint32(e + 8, little);
        if (size > 4) block.fill(0, at, at + size);
      }
      block.fill(0, gps, gpsEnd);
    }
    // Close the gap: later entries and the next-directory offset move up.
    block.copyWithin(entry, entry + 12, end + 4);
    block.fill(0, end - 8, end + 4);
    view.setUint16(root, view.getUint16(root, little) - 1, little);
    return;
  }
}

/** Blanks XMP values: exif:GPSLatitude="…" and <exif:GPSLatitude>…</…>. */
function cleanXmp(buffer: Buffer) {
  const name = "exif:GPS";
  for (let i = buffer.indexOf(name); i >= 0; i = buffer.indexOf(name, i + 1)) {
    let at = i + name.length;
    while (/\w/.test(String.fromCharCode(buffer[at] ?? 0))) at++;
    const rest = buffer.toString("latin1", at, at + 512);
    const value = /^(\s*=\s*(["']))(.*?)\2/s.exec(rest);
    const element = /^([^<>]*>)([^<]*)<\//.exec(rest);
    if (value)
      buffer.fill(
        " ",
        at + value[1].length,
        at + value[1].length + value[3].length,
      );
    else if (element && buffer[i - 1] !== 0x2f)
      buffer.fill(
        " ",
        at + element[1].length,
        at + element[1].length + element[2].length,
      );
  }
}

/**
 * Blanks every GPS position in an image, in place, and returns the same
 * array. The size never changes. It looks for the metadata blocks themselves
 * rather than one file format's layout, so it covers JPEG, WebP, HEIC and
 * AVIF, and the previews some cameras embed.
 */
export function stripGps(bytes: Uint8Array): Uint8Array {
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (const [magic, little] of [
    ["II*\0", true],
    ["MM\0*", false],
  ] as const)
    for (
      let at = buffer.indexOf(magic, 0, "latin1");
      at >= 0;
      at = buffer.indexOf(magic, at + 4, "latin1")
    )
      cleanTiff(bytes, at, little);
  cleanXmp(buffer);
  return bytes;
}
