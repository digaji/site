import { describe, expect, test } from "bun:test";

import { invalidTakenAt, takenAt } from "./taken-at";

describe("takenAt", () => {
  test("accepts a date, a date and time, and what the EXIF plugin writes", () => {
    expect(takenAt("2026-11-01")).toBe("2026-11-01");
    expect(takenAt("2026-11-01T15:57:12")).toBe("2026-11-01T15:57:12");
    expect(takenAt("2026-11-01T13:26:34+07:00")).toBe(
      "2026-11-01T13:26:34+07:00",
    );
  });

  test("reads a space between date and time as T", () => {
    expect(takenAt(" 2026-11-01 15:57 ")).toBe("2026-11-01T15:57");
  });

  test("rejects anything else", () => {
    for (const value of [
      "1 Nov 2026",
      "2026-13-01",
      "2026-02-30",
      "2026-11-01T25:00",
      "",
      null,
      undefined,
    ])
      expect(takenAt(value)).toBeUndefined();
  });
});

describe("invalidTakenAt", () => {
  test("names the first photo with an unreadable time, counting from 1", () => {
    const rows = [
      { taken_at: "2026-11-01" },
      { taken_at: "" },
      { taken_at: "1 Nov 2026" },
    ];
    expect(invalidTakenAt(rows)).toBe(3);
  });

  test("allows empty and valid times", () => {
    expect(
      invalidTakenAt([
        {},
        { taken_at: null },
        { taken_at: "2026-11-01 15:57" },
      ]),
    ).toBeUndefined();
  });
});
