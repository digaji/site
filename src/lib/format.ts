export const MONTHS_LONG =
  "January February March April May June July August September October November December".split(
    " ",
  );
const MONTHS = MONTHS_LONG.map((m) => m.slice(0, 3));
// Dates read in Jakarta time (UTC+7, no daylight saving).
const OFFSET_MS = 7 * 60 * 60 * 1000;

function jakarta(date: Date | string): Date {
  return new Date(new Date(date).getTime() + OFFSET_MS);
}

/** "14 Dec 2026" */
export function formatDate(date: Date | string): string {
  const d = jakarta(date);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "14 Dec", for rows under a year label */
export function formatDay(date: Date | string): string {
  const d = jakarta(date);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** "14 December 2026" */
export function formatLongDate(date: Date | string): string {
  const d = jakarta(date);
  return `${d.getUTCDate()} ${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "2026-12-14", for `<time datetime>` */
export function isoDate(date: Date | string): string {
  return jakarta(date).toISOString().slice(0, 10);
}

/** "2026–now", "2024–2026", or "2023" */
export function yearRange(item: {
  start_year: number;
  end_year?: number;
  current?: boolean;
}): string {
  if (item.current) return `${item.start_year}–now`;
  if (item.end_year && item.end_year !== item.start_year)
    return `${item.start_year}–${item.end_year}`;
  return String(item.start_year);
}

interface Block {
  _type: string;
  children?: { text?: string }[];
}

/** The text of portable text blocks, for meta descriptions. */
export function plainText(blocks: Block[] | undefined): string {
  return (blocks ?? [])
    .filter((b) => b._type === "block")
    .map((b) => (b.children ?? []).map((c) => c.text ?? "").join(""))
    .join(" ")
    .trim();
}
