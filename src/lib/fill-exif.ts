import { readExif, type Exif } from "./exif";

type Row = Record<string, unknown>;

const keys = [
  "takenAt",
  "camera",
  "lens",
  "aperture",
  "shutter",
  "iso",
  "focalLength",
] as const;
const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "";

/**
 * Fills each photo row's empty EXIF fields from its image. Values already set are kept;
 * a row whose image cannot be read is returned unchanged.
 */
export async function fillExif(
  rows: Row[],
  read: (mediaId: string) => Promise<Uint8Array>,
): Promise<Row[]> {
  return Promise.all(
    rows.map(async (row) => {
      const id = (row.image as { id?: unknown } | null | undefined)?.id;
      const missing = keys.filter((key) => isEmpty(row[key]));
      if (typeof id !== "string" || missing.length === 0) return row;
      let exif: Exif;
      try {
        exif = readExif(await read(id));
      } catch {
        return row;
      }
      const filled = { ...row };
      for (const key of missing)
        if (exif[key] !== null) filled[key] = exif[key];
      return filled;
    }),
  );
}
