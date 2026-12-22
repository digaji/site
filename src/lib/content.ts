// Content queries shared by pages and the layout. Each one hands its cache
// hint to Astro's route cache, so an edit in the admin purges the pages that
// show it. EmDash caches each query per request, so the layout and a page can
// ask for the same thing without a second database read.
import type { AstroGlobal } from "astro";
import { getEmDashCollection, getEmDashEntry, type CacheHint } from "emdash";

import { sideThumbs } from "@/lib/photos";

type Astro = Pick<AstroGlobal, "cache" | "locals">;

// A failed query renders as an empty block, but the page must not be cached
// that way: the layout reads `queryFailed` and skips its own cache rule.
function hint(astro: Astro, result: { cacheHint: CacheHint; error?: Error }) {
  if (result.error) {
    console.error(result.error);
    astro.locals.queryFailed = true;
    if (astro.cache?.enabled) astro.cache.set(false);
  } else if (astro.cache?.enabled && !astro.locals.queryFailed) {
    astro.cache.set(result.cacheHint);
  }
}

/** The single `settings` entry, or undefined before the owner creates it. */
export async function getSettings(astro: Astro) {
  const result = await getEmDashCollection("settings", {
    limit: 1,
    orderBy: { created_at: "asc" },
  });
  hint(astro, result);
  return result.entries[0]?.data;
}

/** Newest published posts first. */
export async function getPosts(astro: Astro, limit?: number) {
  const result = await getEmDashCollection("posts", {
    limit,
    orderBy: { published_at: "desc" },
  });
  hint(astro, result);
  return result.entries.map((e) => e.data);
}

/** Newest series first, by the series date. */
export async function getSeries(astro: Astro, limit?: number) {
  const result = await getEmDashCollection("series", {
    limit,
    orderBy: { date: "desc", published_at: "desc" },
  });
  hint(astro, result);
  return result.entries.map((e) => e.data);
}

/** One published post by slug, or undefined (drafts only show in preview). */
export async function getPost(astro: Astro, slug: string) {
  const result = await getEmDashEntry("posts", slug);
  hint(astro, result);
  return result.entry?.data;
}

/** One series by slug, or undefined. */
export async function getOneSeries(astro: Astro, slug: string) {
  const result = await getEmDashEntry("series", slug);
  hint(astro, result);
  return result.entry?.data;
}

/** Every work entry (the page sorts and groups them). */
export async function getWork(astro: Astro) {
  const result = await getEmDashCollection("work");
  hint(astro, result);
  return result.entries.map((e) => e.data);
}

/** What the side column shows, leaving out blocks the page already has. */
export async function getSide(
  astro: Astro & Pick<AstroGlobal, "url">,
  omit: ("writing" | "photos")[] = [],
) {
  const [settings, posts, series] = await Promise.all([
    getSettings(astro),
    omit.includes("writing") ? [] : getPosts(astro, 4),
    omit.includes("photos") ? [] : getSeries(astro, 3),
  ]);
  return {
    portrait: settings?.portrait,
    // Never the post being read
    posts: posts
      .filter((p) => !astro.url.pathname.startsWith(`/writing/${p.slug}`))
      .slice(0, 3),
    thumbs: sideThumbs(series, 4),
  };
}
