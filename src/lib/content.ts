// Content queries shared by pages and the layout. Each one hands its cache
// hint to Astro's route cache, so an edit in the admin purges the pages that
// show it. EmDash caches each query per request, so the layout and a page can
// ask for the same thing without a second database read.
import type { AstroGlobal } from "astro";
import { getEmDashCollection, getEmDashEntry, type CacheHint } from "emdash";

import { sideThumbs } from "@/lib/photos";

type Astro = Pick<AstroGlobal, "cache">;

function hint(astro: Astro, cacheHint: CacheHint) {
  if (astro.cache?.enabled) astro.cache.set(cacheHint);
}

/** The single `settings` entry, or undefined before the owner creates it. */
export async function getSettings(astro: Astro) {
  const { entries, cacheHint } = await getEmDashCollection("settings", {
    limit: 1,
  });
  hint(astro, cacheHint);
  return entries[0]?.data;
}

/** Newest published posts first. */
export async function getPosts(astro: Astro, limit?: number) {
  const { entries, cacheHint } = await getEmDashCollection("posts", {
    limit,
    orderBy: { published_at: "desc" },
  });
  hint(astro, cacheHint);
  return entries.map((e) => e.data);
}

/** Newest series first, by the series date. */
export async function getSeries(astro: Astro, limit?: number) {
  const { entries, cacheHint } = await getEmDashCollection("series", {
    limit,
    orderBy: { date: "desc", published_at: "desc" },
  });
  hint(astro, cacheHint);
  return entries.map((e) => e.data);
}

/** One published post by slug, or undefined (drafts only show in preview). */
export async function getPost(astro: Astro, slug: string) {
  const { entry, cacheHint } = await getEmDashEntry("posts", slug);
  hint(astro, cacheHint);
  return entry?.data;
}

/** One series by slug, or undefined. */
export async function getOneSeries(astro: Astro, slug: string) {
  const { entry, cacheHint } = await getEmDashEntry("series", slug);
  hint(astro, cacheHint);
  return entry?.data;
}

/** Every work entry (the page sorts and groups them). */
export async function getWork(astro: Astro) {
  const { entries, cacheHint } = await getEmDashCollection("work");
  hint(astro, cacheHint);
  return entries.map((e) => e.data);
}

/** What the side column shows, leaving out blocks the page already has. */
export async function getSide(
  astro: Astro,
  omit: ("writing" | "photos")[] = [],
) {
  const [settings, posts, series] = await Promise.all([
    getSettings(astro),
    omit.includes("writing") ? [] : getPosts(astro, 3),
    omit.includes("photos") ? [] : getSeries(astro, 3),
  ]);
  return {
    portrait: settings?.portrait,
    posts,
    thumbs: sideThumbs(series, 4),
  };
}
