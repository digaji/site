// Replaces EmDash's robots.txt to list both sitemaps: EmDash's index of
// collection entries, and ours of the fixed pages. Media files stay
// crawlable: structured data points at them.
import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site, url, cache }) => {
  // A deploy starts a new cache, so a change here shows at once.
  if (cache?.enabled) cache.set({ maxAge: 86400 });
  const origin = (site ?? url).origin;
  return new Response(
    [
      "User-agent: *",
      "Allow: /",
      "Allow: /_emdash/api/media/file/",
      "Disallow: /_emdash/",
      "",
      `Sitemap: ${origin}/sitemap.xml`,
      `Sitemap: ${origin}/sitemap-pages.xml`,
      "",
    ].join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
};
