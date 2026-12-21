# site

My personal site, built with Astro and the EmDash CMS on Cloudflare Workers.

## Setup

```sh
bun install
bunx emdash secrets generate --write # writes EMDASH_ENCRYPTION_KEY to .env
bun run dev
```

The site runs at http://localhost:4321, with the CMS admin at `/_emdash/admin/`.

Run `bun run check` before committing: it covers formatting, lint, types and tests.

## Docs

- [Architecture](docs/architecture.md): content model, pages, photo viewer, EXIF plugin
