/** The URL path of an EmDash media value's original file. */
export function mediaPath(image: {
  id: string;
  src?: string;
  meta?: Record<string, unknown>;
}): string {
  if (image.src) return image.src;
  const key = image.meta?.storageKey;
  return `/_emdash/api/media/file/${typeof key === "string" ? key : image.id}`;
}

const LADDER = [240, 480, 960, 1600, 2400];

/** Source widths for an image shown at most `width` CSS px wide: one fixed
 * ladder for the whole site, up to the first step that covers 2x screens,
 * never above the original's width. */
export function srcWidths(width: number, original = Infinity): number[] {
  const top = LADDER.find((x) => x >= width * 2) ?? Infinity;
  const widths = LADDER.filter((x) => x <= top && x <= original);
  return widths.length ? widths : [Math.min(width, original)];
}
