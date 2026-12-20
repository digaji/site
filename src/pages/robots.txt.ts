// Replaces EmDash's robots.txt to list both sitemaps: EmDash's index of
// collection entries, and ours of the fixed pages.
import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site, url }) => {
  const origin = (site ?? url).origin;
  return new Response(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /_emdash/",
      "",
      `Sitemap: ${origin}/sitemap.xml`,
      `Sitemap: ${origin}/sitemap-pages.xml`,
      "",
    ].join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
};
