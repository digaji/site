import { MONTHS_LONG } from "@/lib/format";

interface Row<I> {
  image?: I;
  pick?: boolean | null;
}

/** Up to `n` frames spread evenly across a roll, in capture order. */
export function pickFrames<I extends { id: string }, R extends Row<I>>(
  rows: R[],
  n: number,
  exclude: string[] = [],
): (R & { image: I })[] {
  const usable = rows.filter(
    (r): r is R & { image: I } => !!r.image && !exclude.includes(r.image.id),
  );
  if (usable.length <= n) return usable;
  return Array.from(
    { length: n },
    (_, i) => usable[Math.floor((i * usable.length) / n)],
  );
}

/** Up to `n` thumbnails, covers first, newest series first, each with its series slug and title. */
export function sideThumbs<I extends { id: string }>(
  series: { slug: string | null; title: string; photos?: Row<I>[] }[],
  n: number,
): { slug: string; title: string; image: I }[] {
  return series
    .flatMap((s) =>
      (s.photos ?? [])
        .filter((r): r is Row<I> & { image: I } => !!r.image)
        .toSorted((a, b) => Number(Boolean(b.pick)) - Number(Boolean(a.pick)))
        .map((r) => ({ slug: s.slug ?? "", title: s.title, image: r.image })),
    )
    .slice(0, n);
}

interface SheetRow {
  image?: { id: string; width?: number; height?: number };
  takenAt?: string | null;
}

/** Frames of a contact sheet: in capture order when every frame has a
 * capture time (else as stored), numbered from 01, with the time as HH:MM
 * and the aspect ratio that sets each frame's width. */
export function sheetFrames<R extends SheetRow>(rows: R[]) {
  const usable = rows.filter(
    (r): r is R & { image: NonNullable<R["image"]> } => !!r.image,
  );
  const timed = usable.every((r) => r.takenAt);
  const ordered = timed
    ? usable.toSorted((a, b) =>
        a.takenAt!.slice(0, 19).localeCompare(b.takenAt!.slice(0, 19)),
      )
    : usable;
  const digits = Math.max(2, String(ordered.length).length);
  return ordered.map((r, i) => {
    const { width, height } = r.image;
    const aspect = width && height ? width / height : 3 / 2;
    return {
      ...r,
      no: String(i + 1).padStart(digits, "0"),
      time:
        r.takenAt && r.takenAt.length >= 16
          ? r.takenAt.slice(11, 16)
          : undefined,
      aspect,
      panorama: aspect >= 2,
    };
  });
}

interface InfoRow {
  caption?: string | null;
  location?: string | null;
  takenAt?: string | null;
  camera?: string | null;
  lens?: string | null;
  aperture?: string | null;
  shutter?: string | null;
  iso?: number | null;
  focalLength?: string | null;
}

const join = (parts: unknown[]) => parts.filter(Boolean).join(", ");

/** What the viewer shows under a photo, as lines with the empty parts left out. */
export function frameInfo(row: InfoRow) {
  let when = "";
  if (row.takenAt) {
    const [y, m, d] = row.takenAt.slice(0, 10).split("-").map(Number);
    when = join([
      `${d} ${MONTHS_LONG[m - 1]} ${y}`,
      row.takenAt.length >= 16 && row.takenAt.slice(11, 16),
    ]);
  }
  return {
    caption: row.caption ?? "",
    place: [row.location, when].filter((s): s is string => !!s),
    gear: [
      join([row.camera, row.lens]),
      join([
        row.aperture,
        row.shutter,
        row.iso && `ISO ${row.iso}`,
        row.focalLength,
      ]),
    ].filter(Boolean),
  };
}
