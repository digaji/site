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

Collections are defined in `seed/seed.json`. After changing the schema, restart the dev server (it regenerates `emdash-env.d.ts`) or run `bunx emdash types`.
