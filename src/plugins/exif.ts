import { definePlugin, MAX_PLUGIN_MEDIA_READ_BYTES } from "emdash";

// EXIF sits at the start of a JPEG; parse only this much.
const LEADING_BYTES = 256 * 1024;

/** Fills in the EXIF of new photos in a `series` entry when it is saved. */
export function createPlugin() {
  return definePlugin({
    id: "exif",
    version: "0.1.0",
    capabilities: ["content:write", "media:bytes:read"],
    hooks: {
      "content:beforeSave": {
        // A slow or failed read must never block the save.
        errorPolicy: "continue",
        timeout: 30_000,
        handler: async ({ collection, content }, ctx) => {
          const readBytes = ctx.media?.readBytes;
          if (
            collection !== "series" ||
            !Array.isArray(content.photos) ||
            !readBytes
          )
            return;
          // Loaded here so visitors' requests never carry the EXIF parser.
          const { fillExif } = await import("../lib/fill-exif");
          // readBytes refuses a file over maxBytes rather than truncating it.
          const read = async (id: string) =>
            (
              await readBytes(id, { maxBytes: MAX_PLUGIN_MEDIA_READ_BYTES })
            ).bytes.subarray(0, LEADING_BYTES);
          return { ...content, photos: await fillExif(content.photos, read) };
        },
      },
    },
  });
}
