import { bindings, defineConfig, exports, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "jasonjw-site",
    compatibilityDate: "2026-02-24",
    compatibilityFlags: ["nodejs_compat"],
    observability: { enabled: true },
    entrypoint: "./src/worker.ts",
    // Site imports and exports need Workers Paid; Free's 10 ms CPU limit is unsuitable for media hashing.
    // For larger transfers, optionally set a higher CPU limit and redeploy after changing the plan or setting.
    // limits: {
    // 	cpuMs: 300000,
    // },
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
      // Sandboxed plugins require Worker Loader, available on Workers paid plans. Uncomment to enable:
      // LOADER: bindings.workerLoader(),
    },
    exports: {
      EmDashRoom: exports.durableObject({
        storage: "sqlite",
      }),
    },
  },
});
