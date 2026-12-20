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

/** Up to `n` thumbnails, covers first, newest series first, each with its series slug. */
export function sideThumbs<I extends { id: string }>(
  series: { slug: string | null; photos?: Row<I>[] }[],
  n: number,
): { slug: string; image: I }[] {
  return series
    .flatMap((s) =>
      (s.photos ?? [])
        .filter((r): r is Row<I> & { image: I } => !!r.image)
        .toSorted((a, b) => Number(Boolean(b.pick)) - Number(Boolean(a.pick)))
        .map((r) => ({ slug: s.slug ?? "", image: r.image })),
    )
    .slice(0, n);
}
