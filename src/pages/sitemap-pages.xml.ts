// The fixed pages, which EmDash's sitemap (collection entries only) leaves out.
import type { APIRoute } from "astro";

import { NAV } from "@/lib/site";

export const GET: APIRoute = ({ site, url, cache }) => {
  // A deploy starts a new cache, so a change here shows at once.
  if (cache?.enabled) cache.set({ maxAge: 86400 });
  const urls = NAV.map(
    (n) => `  <url><loc>${new URL(n.href, site ?? url).href}</loc></url>`,
  );
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      "</urlset>",
      "",
    ].join("\n"),
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
