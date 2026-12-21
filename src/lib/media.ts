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

// Use shared cacheable widths, including a native-size last step when
// the source falls between steps. A large display tops out at 4K.
const LADDER = [
  240, 360, 480, 640, 800, 960, 1200, 1440, 1600, 1920, 2400, 2880, 3200, 3840,
];

export function srcWidths(width: number, original = Infinity): number[] {
  const top = Math.min(original, LADDER.find((x) => x >= width * 3) ?? 3840);
  return [...LADDER.filter((x) => x < top), top];
}
