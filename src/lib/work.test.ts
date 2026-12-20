import { describe, expect, test } from "bun:test";

import { groupWork } from "./work";

const item = (
  kind: "role" | "project" | "community" | "education",
  name: string,
  start_year: number,
  extra: { end_year?: number; current?: boolean } = {},
) => ({ kind, name, start_year, ...extra });

describe("groupWork", () => {
  test("groups by kind in the order Roles, Projects, Community, Education", () => {
    const groups = groupWork([
      item("education", "BINUS", 2020),
      item("community", "GDG", 2024),
      item("role", "Deloitte", 2024),
      item("project", "Wonder Reader", 2023),
    ]);
    expect(groups.map((g) => g.label)).toEqual([
      "Roles",
      "Projects",
      "Community",
      "Education",
    ]);
  });

  test("leaves out kinds with no entries", () => {
    const groups = groupWork([item("project", "Wonder Reader", 2023)]);
    expect(groups.map((g) => g.kind)).toEqual(["project"]);
    expect(groupWork([])).toEqual([]);
  });

  test("puts current entries first, then newest start year", () => {
    const groups = groupWork([
      item("role", "Old", 2020, { end_year: 2022 }),
      item("role", "Deloitte", 2024, { end_year: 2026 }),
      item("role", "Current", 2023, { current: true }),
      item("role", "Newer", 2025, { end_year: 2025 }),
    ]);
    expect(groups[0].items.map((i) => i.name)).toEqual([
      "Current",
      "Newer",
      "Deloitte",
      "Old",
    ]);
  });
});
