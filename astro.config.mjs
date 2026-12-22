import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import { d1 } from "@emdash-cms/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import { cacheCloudflare } from "@astrojs/cloudflare/cache";
import { defineConfig, fontProviders } from "astro/config";
import emdash from "emdash/astro";
import { fileURLToPath } from "node:url";

const local = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  // Canonical origin; previews can override it at build time.
  site: process.env.PUBLIC_SITE_URL ?? "https://jasonjw.com",
  output: "server",
  adapter: cloudflare(),
  integrations: [
    react(),
    emdash({
      database: d1({ binding: "DB", session: "auto", coalesce: true }),
      storage: {
        entrypoint: local("./src/storage/r2.ts"),
        config: { binding: "MEDIA" },
      },
      admin: {
        siteName: "Jason Jeremy Wijadi",
        // Features this site doesn't use; their pages still open by URL.
        hiddenNavItems: [
          "comments",
          "menus",
          "widgets",
          "sections",
          "bylines",
          "import",
        ],
      },
      plugins: [
        {
          id: "exif",
          version: "0.1.0",
          format: "native",
          entrypoint: local("./src/plugins/exif.ts"),
        },
        {
          id: "save-rules",
          version: "0.1.0",
          format: "native",
          entrypoint: local("./src/plugins/save-rules.ts"),
        },
      ],
    }),
  ],
  cache: { provider: cacheCloudflare() },
  fonts: [
    {
      name: "Plus Jakarta Sans",
      cssVariable: "--font-jakarta",
      provider: fontProviders.fontsource(),
      weights: ["400 600"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["system-ui", "sans-serif"],
    },
    {
      name: "Newsreader",
      cssVariable: "--font-newsreader",
      provider: fontProviders.fontsource(),
      weights: ["400 500"],
      styles: ["normal", "italic"],
      subsets: ["latin"],
      fallbacks: ["Georgia", "serif"],
    },
  ],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});
