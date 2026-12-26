import { bindings, defineConfig, exports, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "jasonjw-site",
    compatibilityDate: "2026-02-24",
    compatibilityFlags: ["nodejs_compat"],
    observability: { enabled: true },
    entrypoint: "./src/worker.ts",
    // Site imports and exports need Workers Paid; Free's 10 ms CPU limit is unsuitable for media hashing.
    triggers: [
      triggers.scheduled({
        schedule: "* * * * *",
      }),
    ],
    env: {
      DB: bindings.d1({
        name: "jasonjw-site",
      }),
      MEDIA: bindings.r2({
        name: "jasonjw-site-media",
      }),
      EMDASH_ROOMS: bindings.durableObject({
        worker: "jasonjw-site",
        exportName: "EmDashRoom",
      }),
    },
    exports: {
      EmDashRoom: exports.durableObject({
        storage: "sqlite",
      }),
    },
  },
});
