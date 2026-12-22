import { expect, test } from "bun:test";

import { rejectSave } from "./save-rules";

const none = async () => false;
const some = async () => true;

test("rejects a second site entry", async () => {
  const save = { collection: "settings", isNew: true, content: {} };
  expect(await rejectSave(save, some)).toContain("already");
  expect(await rejectSave(save, none)).toBeUndefined();
});

test("allows edits to the site entry", async () => {
  const save = { collection: "settings", isNew: false, content: {} };
  expect(await rejectSave(save, some)).toBeUndefined();
});

test("rejects a series with a capture time the site cannot show", async () => {
  const content = {
    photos: [{ taken_at: "2026-11-01 15:57" }, { taken_at: "1 Nov 2026" }],
  };
  const reason = await rejectSave(
    { collection: "series", isNew: false, content },
    none,
  );
  expect(reason).toContain("Photo 2");
  expect(reason).toContain("2026-11-01 15:57");
});

test("allows a partial series update without photos, and other collections", async () => {
  expect(
    await rejectSave({ collection: "series", isNew: false, content: {} }, none),
  ).toBeUndefined();
  expect(
    await rejectSave({ collection: "posts", isNew: true, content: {} }, some),
  ).toBeUndefined();
});
