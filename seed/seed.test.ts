import { expect, test } from "bun:test";
import { validateSeed, type SeedFile } from "emdash";

import seed from "./seed.json";

const fields = (collection: string) =>
  Object.fromEntries(
    (seed as SeedFile).collections
      ?.find((c) => c.slug === collection)
      ?.fields.map((f) => [f.slug, f.type]) ?? [],
  );

test("is a valid EmDash seed with schema only", () => {
  const result = validateSeed(seed);
  expect(result.errors).toEqual([]);
  expect(result.warnings).toEqual([]);
  expect((seed as SeedFile).content).toBeUndefined();
  expect((seed as SeedFile).collections?.map((c) => c.slug)).toEqual([
    "posts",
    "series",
    "work",
    "settings",
  ]);
});

test("defines the content model", () => {
  expect(fields("posts")).toEqual({
    title: "string",
    summary: "string",
    body: "portableText",
  });
  expect(fields("work")).toEqual({
    kind: "select",
    name: "string",
    position: "string",
    start_year: "integer",
    end_year: "integer",
    current: "boolean",
    summary: "text",
    link: "url",
    photo: "image",
    photo_caption: "string",
    body: "portableText",
  });
  expect(fields("series")).toEqual({
    title: "string",
    date: "datetime",
    note: "text",
    photos: "repeater",
  });
  expect(fields("settings")).toEqual({
    statement: "text",
    now: "text",
    lead_photo: "image",
    lead_photo_phone: "image",
    lead_caption: "string",
    portrait: "image",
    about: "portableText",
  });
});

test("gives each series photo row its image, caption, place, EXIF and pick", () => {
  const photos = (seed as SeedFile).collections
    ?.find((c) => c.slug === "series")
    ?.fields.find((f) => f.slug === "photos");
  const subFields = photos?.validation?.subFields as {
    slug: string;
    type: string;
  }[];
  expect(Object.fromEntries(subFields.map((f) => [f.slug, f.type]))).toEqual({
    image: "image",
    caption: "string",
    location: "string",
    taken_at: "string",
    camera: "string",
    lens: "string",
    aperture: "string",
    shutter: "string",
    iso: "integer",
    focal_length: "string",
    pick: "boolean",
  });
});

const collection = (slug: string) =>
  (seed as SeedFile).collections?.find((c) => c.slug === slug);

test("edits to anything published stay drafts until they are published", () => {
  for (const slug of ["posts", "series", "work", "settings"])
    expect(collection(slug)?.supports).toEqual(
      expect.arrayContaining(["drafts", "revisions"]),
    );
});

test("entries with a page of their own can be previewed", () => {
  expect(collection("posts")?.supports).toContain("preview");
  expect(collection("series")?.supports).toContain("preview");
});

test("lists the collections in the order they are used", () => {
  const order = ["posts", "series", "work", "settings"].map(
    (slug) => collection(slug)?.sortOrder,
  );
  expect(order).toEqual([1, 2, 3, 4]);
});

test("names the site entry by its statement, not a photo caption", () => {
  expect(collection("settings")?.titleField).toBe("statement");
  expect(collection("settings")?.admin?.quickCreate).toBe(false);
});

test("calls the pick by the name the site shows, and says how to write a time", () => {
  const photos = collection("series")?.fields.find((f) => f.slug === "photos");
  const labels = Object.fromEntries(
    (photos?.validation?.subFields as { slug: string; label: string }[]).map(
      (f) => [f.slug, f.label],
    ),
  );
  expect(labels.pick).toBe("Pick");
  expect(labels.taken_at).toBe("Taken at (2026-11-01 15:57)");
});

test("uses field names EmDash can track media usage by", () => {
  for (const { fields } of (seed as SeedFile).collections ?? [])
    for (const field of fields) {
      const subFields = (field.validation?.subFields ?? []) as {
        slug: string;
      }[];
      for (const { slug } of [field, ...subFields])
        expect(slug).toMatch(/^[a-z][a-z0-9_]*$/);
    }
});
