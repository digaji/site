/** Escape text for an XML element or attribute. */
export function xmlEscape(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
}

/** Rendered post HTML made fit for a feed reader: absolute URLs, no scripts,
 * styles or inline placeholder styles. */
export function feedHtml(html: string, origin: string): string {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, "")
    .replace(/\s+style="[^"]*"/g, "")
    .replace(/\b(src|href)="\/(?!\/)/g, `$1="${origin}/`)
    .replace(/\bsrcset="([^"]*)"/g, (_, set: string) => {
      const abs = set.replace(/(^|,\s*)\//g, `$1${origin}/`);
      return `srcset="${abs}"`;
    });
}
