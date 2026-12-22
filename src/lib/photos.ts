import { MONTHS_LONG } from "@/lib/format";
import { takenAt } from "@/lib/taken-at";

interface Row<I> {
  image?: I;
  pick?: boolean | null;
}

/** Up to `n` frames spread evenly across a roll, in capture order. The pick
 * is always among them, in place of its nearest neighbour. */
export function pickFrames<I extends { id: string }, R extends Row<I>>(
  rows: R[],
  n: number,
  exclude: string[] = [],
): (R & { image: I })[] {
  const usable = rows.filter(
    (r): r is R & { image: I } => !!r.image && !exclude.includes(r.image.id),
  );
  if (usable.length <= n) return usable;
  const at = Array.from({ length: n }, (_, i) =>
    Math.floor((i * usable.length) / n),
  );
  const pick = usable.findIndex((r) => r.pick);
  if (pick >= 0 && !at.includes(pick)) {
    const gaps = at.map((i) => Math.abs(i - pick));
    at[gaps.indexOf(Math.min(...gaps))] = pick;
  }
  return at.map((i) => usable[i]);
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
  taken_at?: string | null;
}

/** Frames of a contact sheet: in capture order when every frame has a
 * capture time (else as stored), numbered from 01, with the time as HH:MM
 * and the aspect ratio that sets each frame's width. */
export function sheetFrames<R extends SheetRow>(rows: R[]) {
  const usable = rows
    .filter((r): r is R & { image: NonNullable<R["image"]> } => !!r.image)
    .map((r) => ({ ...r, taken_at: takenAt(r.taken_at) }));
  const timed = usable.every((r) => r.taken_at);
  const ordered = timed
    ? usable.toSorted((a, b) =>
        a.taken_at!.slice(0, 19).localeCompare(b.taken_at!.slice(0, 19)),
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
        r.taken_at && r.taken_at.length >= 16
          ? r.taken_at.slice(11, 16)
          : undefined,
      aspect,
      panorama: aspect >= 2,
    };
  });
}

interface InfoRow {
  caption?: string | null;
  location?: string | null;
  taken_at?: string | null;
  camera?: string | null;
  lens?: string | null;
  aperture?: string | null;
  shutter?: string | null;
  iso?: number | null;
  focal_length?: string | null;
}

const join = (parts: unknown[]) => parts.filter(Boolean).join(", ");

/** What the viewer shows under a photo, as lines with the empty parts left out. */
export function frameInfo(row: InfoRow) {
  let when = "";
  const taken = takenAt(row.taken_at);
  if (taken) {
    const [y, m, d] = taken.slice(0, 10).split("-").map(Number);
    when = join([
      `${d} ${MONTHS_LONG[m - 1]} ${y}`,
      taken.length >= 16 && taken.slice(11, 16),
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
        row.focal_length,
      ]),
    ].filter(Boolean),
  };
}
