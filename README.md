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

- `src/layouts/Base.astro` is the frame: head tags, breadcrumb title, nav, side column, footer. Props: `title` (omit on home), `description`, `image` (og:image), `jsonLd`, `sideOmit` (`"writing"`/`"photos"` blocks the page already shows), `ogType`, `noindex`.
- Query content through `src/lib/content.ts` in the page's frontmatter. Each helper passes EmDash's cache hint to Astro's route cache (Cloudflare provider), and the layout caches pages for an hour; EmDash purges by collection tag on every edit. Response headers go out at the layout's first `await`, so hints from queries in components are lost.
- Render images with `src/components/Photo.astro` (EmDash's `Image` with width/height, `sizes`, fixed widths, lazy unless `priority`).
- Design tokens live in `src/styles/global.css` (`@theme`): colours `page`, `ink`, `muted`, `seam`, `rule`, `accent`, `mat`; breakpoints `md` (720px) and `lg` (1180px). `.frame`, `.measure`, `.lead`, `.margin-photo` and `.prose` are the few component classes.
- Every block hides itself when it has no content; the site renders with an empty database.
- EmDash serves `/sitemap.xml` (collections with `seo` support); `src/pages/sitemap-pages.xml.ts` lists the fixed pages and `src/pages/robots.txt.ts` names both.

## EXIF plugin

`src/plugins/exif.ts` runs when a `series` entry is saved. For each photo row with an image, it reads the image's EXIF (`src/lib/exif.ts`) and fills in any of `takenAt`, `camera`, `lens`, `aperture`, `shutter`, `iso` and `focalLength` that are empty. It never changes a value already entered, and a file it can't read doesn't stop the save. The test fixtures in `src/lib/__fixtures__/` are synthetic. To regenerate them, run `bun scripts/make-exif-fixtures.ts` (needs ImageMagick).
