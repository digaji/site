const FORMAT =
  /^(\d{4})-(\d\d)-(\d\d)(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:Z|[+-]\d\d:\d\d)?)?$/;

/** A photo's capture time as "2026-11-01T15:57", or undefined when it is
 * empty or not a real date. A space may stand in for the T. */
export function takenAt(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  const text = value.trim().replace(" ", "T");
  const match = FORMAT.exec(text);
  if (!match) return;
  const [y, m, d] = match.slice(1, 4).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d
    ? text
    : undefined;
}

/** The number (from 1) of the first photo whose capture time can't be read. */
export function invalidTakenAt(
  rows: { taken_at?: unknown }[],
): number | undefined {
  const i = rows.findIndex((r) => r.taken_at && !takenAt(r.taken_at));
  return i < 0 ? undefined : i + 1;
}
