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

// The longest side of any rendition: a 4K display. EmDash serves the full
// original instead of resizing past 4000px on either side.
const MAX_SIDE = 3840;

/** The widest rendition of an image that keeps both its sides in bounds. */
export function renditionLimit(image: {
  width?: number;
  height?: number;
}): number {
  const { width, height } = image;
  if (!width) return Infinity;
  const longest = Math.max(width, height ?? 0);
  return Math.round(width * Math.min(1, MAX_SIDE / longest));
}

// Use shared cacheable widths, including a native-size last step when
// the source falls between steps. A large display tops out at 4K.
const LADDER = [
  240,
  360,
  480,
  640,
  800,
  960,
  1200,
  1440,
  1600,
  1920,
  2400,
  2880,
  3200,
  MAX_SIDE,
];

export function srcWidths(width: number, original = Infinity): number[] {
  const top = Math.min(
    original,
    LADDER.find((x) => x >= width * 3) ?? MAX_SIDE,
  );
  return [...LADDER.filter((x) => x < top), top];
}

/** The media value of a portable text image block, if it has a file. */
export function blockImage(block: {
  asset?: { _ref: string; url?: string; provider?: string };
  alt?: string;
  width?: number;
  height?: number;
  blurhash?: string;
  dominantColor?: string;
}) {
  const { asset, alt, width, height, blurhash, dominantColor } = block;
  if (!asset) return;
  const { _ref: id, url: src, provider } = asset;
  return { id, src, provider, alt, width, height, blurhash, dominantColor };
}
