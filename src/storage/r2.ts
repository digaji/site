// EmDash's R2 storage, with the GPS position taken out of every image before
// it is stored. All upload routes end here, so none can skip it.
import { createStorage as createR2 } from "@emdash-cms/cloudflare/storage/r2";
import type { Storage } from "emdash";

import { stripGps } from "../lib/gps";

export function createStorage(config: Record<string, unknown>): Storage {
  const storage = createR2(config);
  const upload = storage.upload.bind(storage);
  storage.upload = async (file) => {
    if (!file.contentType.startsWith("image/")) return upload(file);
    const bytes =
      file.body instanceof Uint8Array
        ? file.body
        : new Uint8Array(await new Response(file.body).arrayBuffer());
    return upload({ ...file, body: stripGps(bytes) });
  };
  return storage;
}
