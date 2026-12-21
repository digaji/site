# site

Personal site. Astro 7 with the EmDash CMS on Cloudflare Workers (D1, R2, KV sessions), styled with Tailwind CSS 4.

## Setup

```sh
bun install
bunx emdash secrets generate --write   # writes EMDASH_ENCRYPTION_KEY to .env (git-ignored)
bun run dev
```

The site runs at http://localhost:4321 and the CMS admin at `/_emdash/admin/`. Local dev emulates D1, R2 and KV under `.cloudflare/state/`.

## Commands

| Command                | Action                                  |
| ---------------------- | --------------------------------------- |
| `bun run dev`          | Start the dev server                    |
| `bun run build`        | Build the Worker                        |
| `bun run preview`      | Preview the build locally               |
| `bun run format`       | Format with Prettier                    |
| `bun run format:check` | Check formatting                        |
| `bun run lint`         | Lint with ESLint                        |
| `bun run typecheck`    | Type-check with `astro check`           |
| `bun run test`         | Run unit tests with `bun test`          |
| `bun run check`        | Run format:check, lint, typecheck, test |

## Content model

The schema lives in `seed/seed.json` (collections and fields only, no entries): `posts`, `work`, `series` and `settings` (one entry holding the home and about page text). EmDash applies it to an empty database on first start. After changing it, restart the dev server (it regenerates `emdash-env.d.ts`) or run `bunx emdash types`.

To reset local data, stop the dev server and delete `.cloudflare/state/`. The next `bun run dev` starts from an empty D1/R2 and applies the seed again. `/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin` signs in as a dev admin without a passkey (dev server only).

## Pages

- `src/layouts/Base.astro` is the frame: head tags, breadcrumb title, nav, side column, footer. Props: `title` (omit on home), `description`, `image` (og:image, served as a 1200px-wide JPEG rendition with its width, height and alt), `jsonLd`, `sideOmit` (`"writing"`/`"photos"` blocks the page already shows), `ogType`, `published`/`modified` (article times, posts), `noindex`, `ownHeading` (the page renders its own h1, so the header title is a paragraph).
- Query content through `src/lib/content.ts` in the page's frontmatter. Each helper passes EmDash's cache hint to Astro's route cache (Cloudflare provider), and the layout caches pages for an hour; EmDash purges by collection tag on every edit. Response headers go out at the layout's first `await`, so hints from queries in components are lost. `getPost`/`getOneSeries` return published entries only; a page rewrites to `/404` when they return nothing. A failed query is logged and renders as an empty block, and the page is then not cached (`locals.queryFailed`, `src/env.d.ts`).
- Render images with `src/components/Photo.astro` (EmDash's `Image` with width/height, `sizes`, fixed widths, lazy unless `priority`).
- `src/components/Prose.astro` renders portable text with two overrides: image blocks go through Photo (`PostImage.astro`; alignment `wide` or `full` runs into the margin column), code blocks through Shiki (`CodeBlock.astro`, `src/lib/highlight.ts`: GitHub light and dark themes, a short language list loaded on the first code block; other languages render as plain code).
- Design tokens live in `src/styles/global.css` (`@theme`): colours `page`, `ink`, `muted`, `seam`, `rule`, `accent`, `mat`; breakpoints `md` (720px), `sidebar` (900px) and `lg` (1180px). `.frame`, `.measure`, `.lead`, `.margin-photo`, `.prose` and the contact sheet (`.sheet`, `.frames`, `.shot`) are the few component classes.
- Writing and photos indexes group by Jakarta year (`src/lib/archive.ts`).
- The contact sheet (`/photos/[slug]`): `sheetFrames` in `src/lib/photos.ts` orders frames (by `takenAt` when every frame has one, else as stored), numbers them and gives each its aspect ratio. In CSS each frame is as wide as its aspect ratio at a row height set from the sheet's width (about three 3:2 frames a row, two below 600px, where a panorama takes its own row). A row grows at most 10% to fill; the last row never grows.
- The photo viewer uses `src/components/Viewer.astro` (the `<dialog>`) and `src/scripts/viewer.ts`. Frames are links to a large rendition marked `data-viewer-index`; without JS they open the image. Click or tap a detail to zoom in, or focus the photo and press Enter to zoom at the center. The bottom-right viewfinder tracks the visible area. Drag or scroll to pan, then click again to fit. Touch screens keep native pinch zoom. The URL never changes. The caption lines come from `frameInfo` in `src/lib/photos.ts`.
- Every block hides itself when it has no content; the site renders with an empty database.
- EmDash serves `/sitemap.xml` (collections with `seo` support: posts and series); `src/pages/sitemap-pages.xml.ts` lists the fixed pages and `src/pages/robots.txt.ts` names both. `src/pages/rss.xml.astro` is the RSS feed with full post content; it is a partial page so Astro adds no doctype, and tags Astro's parser can't take (`<link>`, `content:encoded`) are written as strings.
- `public/favicon.svg` is an ink square that follows the colour scheme.

## EXIF plugin

`src/plugins/exif.ts` runs when a `series` entry is saved. For each photo row with an image, it reads the image's EXIF (`src/lib/exif.ts`) and fills in any of `takenAt`, `camera`, `lens`, `aperture`, `shutter`, `iso` and `focalLength` that are empty. It never changes a value already entered, and a file it can't read doesn't stop the save. Images are read one at a time (each whole file is downloaded, then only its first 256 KB parsed); a file over 16 MB, EmDash's plugin read limit, is skipped. A row whose image has no EXIF for an empty field is read again on every save. The test fixtures in `src/lib/__fixtures__/` are synthetic. To regenerate them, run `bun scripts/make-exif-fixtures.ts` (needs ImageMagick).
