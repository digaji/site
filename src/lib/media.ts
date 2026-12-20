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
