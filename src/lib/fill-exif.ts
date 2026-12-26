import { readExif, type Exif } from "./exif";

type Row = Record<string, unknown>;

const keys = [
  "taken_at",
  "camera",
  "lens",
  "aperture",
  "shutter",
  "iso",
  "focal_length",
] as const;
const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "";

/**
 * Fills the EXIF fields of each photo row that has none from its image. A row with any
 * value, typed or filled earlier, is left as it is, so its file isn't downloaded again on
 * every autosave. Images are read one at a time, so memory holds one file however long
 * the series is.
 */
export async function fillExif(
  rows: Row[],
  read: (mediaId: string) => Promise<Uint8Array>,
): Promise<Row[]> {
  const filled: Row[] = [];
  for (const row of rows) {
    const id = (row.image as { id?: unknown } | null | undefined)?.id;
    if (typeof id !== "string" || !keys.every((key) => isEmpty(row[key]))) {
      filled.push(row);
      continue;
    }
    let exif: Exif;
    try {
      exif = readExif(await read(id));
    } catch {
      filled.push(row);
      continue;
    }
    const next = { ...row };
    for (const key of keys) if (exif[key] !== null) next[key] = exif[key];
    filled.push(next);
  }
  return filled;
}
