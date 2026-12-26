import { beforeEach, expect, mock, test } from "bun:test";

// The bucket stands in for R2, the only thing the storage gets from Cloudflare.
const put = mock(async (_key: string, body: Uint8Array) => ({
  size: body.byteLength,
}));
mock.module("cloudflare:workers", () => ({ env: { MEDIA: { put } } }));
const { createStorage } = await import("./r2");

const storage = createStorage({ binding: "MEDIA" });
const gps = 'exif:GPSLatitude="6,12.5S"';
const photo = () => new TextEncoder().encode(`<x:xmpmeta ${gps} a="1"/>`);
const stored = () => new TextDecoder().decode(put.mock.calls[0][1]);

beforeEach(() => void put.mockClear());

test("stores an uploaded image without its GPS position", async () => {
  await storage.upload({ key: "a", body: photo(), contentType: "image/jpeg" });
  expect(stored()).toContain('a="1"');
  expect(stored()).not.toContain("6,12.5S");
});

test("cleans an image that arrives as a stream", async () => {
  const body = new Response(photo()).body!;
  await storage.upload({ key: "a", body, contentType: "image/webp" });
  expect(stored()).toContain('a="1"');
  expect(stored()).not.toContain("6,12.5S");
});

test("stores other files as they are", async () => {
  const body = photo();
  await storage.upload({ key: "a", body, contentType: "application/pdf" });
  expect(put.mock.calls[0][1]).toBe(body);
  expect(stored()).toContain(gps);
});
