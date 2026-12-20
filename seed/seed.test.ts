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
    "work",
    "series",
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
    takenAt: "string",
    camera: "string",
    lens: "string",
    aperture: "string",
    shutter: "string",
    iso: "integer",
    focalLength: "string",
    pick: "boolean",
  });
});
