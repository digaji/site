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
 * Fills each photo row's empty EXIF fields from its image. Values already set are kept;
 * a row whose image cannot be read is returned unchanged. Images are read one at a time,
 * so memory holds one file however long the series is.
 */
export async function fillExif(
  rows: Row[],
  read: (mediaId: string) => Promise<Uint8Array>,
): Promise<Row[]> {
  const filled: Row[] = [];
  for (const row of rows) {
    const id = (row.image as { id?: unknown } | null | undefined)?.id;
    const missing = keys.filter((key) => isEmpty(row[key]));
    if (typeof id !== "string" || missing.length === 0) {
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
    for (const key of missing) if (exif[key] !== null) next[key] = exif[key];
    filled.push(next);
  }
  return filled;
}
