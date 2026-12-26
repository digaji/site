import { expect, test } from "bun:test";

import { createPlugin } from "./exif";

const ricoh = new Uint8Array(
  await Bun.file(
    new URL("../lib/__fixtures__/ricoh-gr-iv.jpg", import.meta.url),
  ).arrayBuffer(),
);
const hook = createPlugin().hooks["content:beforeSave"];
const save = (collection: string) =>
  hook!.handler(
    {
      collection,
      isNew: false,
      content: { title: "Bandung", photos: [{ image: { id: "ricoh" } }] },
    } as never,
    { media: { readBytes: async () => ({ bytes: ricoh }) } } as never,
  );

test("fills the photos of a saved series and keeps its other fields", async () => {
  expect(await save("series")).toMatchObject({
    title: "Bandung",
    photos: [{ image: { id: "ricoh" }, camera: "Ricoh GR IV" }],
  });
});

test("leaves other collections alone", async () => {
  expect(await save("posts")).toBeUndefined();
});
