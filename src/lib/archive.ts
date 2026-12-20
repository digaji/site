import { isoDate } from "@/lib/format";

/** Items grouped under their (Jakarta) year, in the order given. */
export function byYear<T>(
  items: T[],
  dateOf: (item: T) => Date | string | null | undefined,
): { year: string; items: T[] }[] {
  const groups: { year: string; items: T[] }[] = [];
  for (const item of items) {
    const date = dateOf(item);
    if (!date) continue;
    const year = isoDate(date).slice(0, 4);
    const last = groups.at(-1);
    if (last?.year === year) last.items.push(item);
    else groups.push({ year, items: [item] });
  }
  return groups;
}

/** The posts either side of `slug` in a newest-first list. */
export function neighbours<T extends { slug: string | null }>(
  items: T[],
  slug: string,
): { older?: T; newer?: T } {
  const i = items.findIndex((p) => p.slug === slug);
  if (i < 0) return {};
  return {
    ...(i + 1 < items.length && { older: items[i + 1] }),
    ...(i > 0 && { newer: items[i - 1] }),
  };
}
