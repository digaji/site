import { describe, expect, test } from "bun:test";

import { byYear, neighbours } from "./archive";

describe("byYear", () => {
  test("groups items under their Jakarta year, keeping their order", () => {
    const items = [
      { id: "a", at: "2026-12-14T09:00:00Z" },
      { id: "b", at: "2026-01-02T09:00:00Z" },
      { id: "c", at: "2025-12-31T18:00:00Z" }, // 1 Jan 2026 in Jakarta
      { id: "d", at: "2025-05-04T09:00:00Z" },
    ];
    const groups = byYear(items, (i) => i.at);
    expect(groups.map((g) => [g.year, g.items.map((i) => i.id)])).toEqual([
      ["2026", ["a", "b", "c"]],
      ["2025", ["d"]],
    ]);
  });

  test("leaves out items without a date, and gives nothing for nothing", () => {
    expect(byYear([{ at: null }], (i) => i.at)).toEqual([]);
    expect(byYear([], () => null)).toEqual([]);
  });
});

describe("neighbours", () => {
  // newest first, as the writing index lists them
  const posts = [{ slug: "c" }, { slug: "b" }, { slug: "a" }];

  test("older is the next item in a newest-first list, newer the previous", () => {
    expect(neighbours(posts, "b")).toEqual({
      older: { slug: "a" },
      newer: { slug: "c" },
    });
  });

  test("the ends have one neighbour; an unknown slug has none", () => {
    expect(neighbours(posts, "c")).toEqual({ older: { slug: "b" } });
    expect(neighbours(posts, "a")).toEqual({ newer: { slug: "b" } });
    expect(neighbours(posts, "x")).toEqual({});
  });
});
