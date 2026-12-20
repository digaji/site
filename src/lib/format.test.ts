import { describe, expect, test } from "bun:test";

import {
  formatDate,
  formatDay,
  formatLongDate,
  isoDate,
  plainText,
  yearRange,
} from "./format";

describe("formatDate", () => {
  test("writes day, short month and year", () => {
    expect(formatDate(new Date("2026-12-14T09:00:00Z"))).toBe("14 Dec 2026");
    expect(formatDate("2026-09-05T00:00:00.000Z")).toBe("5 Sep 2026");
  });

  test("uses Jakarta time, so a late-evening UTC date moves to the next day", () => {
    expect(formatDate("2026-10-31T18:30:00Z")).toBe("1 Nov 2026");
  });
});

describe("isoDate", () => {
  test("gives the Jakarta calendar date for a datetime attribute", () => {
    expect(isoDate("2026-10-31T18:30:00Z")).toBe("2026-11-01");
    expect(isoDate(new Date("2026-12-14T09:00:00Z"))).toBe("2026-12-14");
  });
});

describe("yearRange", () => {
  test("current entries run to now", () => {
    expect(yearRange({ start_year: 2026, current: true })).toBe("2026–now");
    expect(yearRange({ start_year: 2024, end_year: 2025, current: true })).toBe(
      "2024–now",
    );
  });

  test("finished entries show both years", () => {
    expect(yearRange({ start_year: 2024, end_year: 2026 })).toBe("2024–2026");
  });

  test("a single year when start and end match or there is no end", () => {
    expect(yearRange({ start_year: 2023, end_year: 2023 })).toBe("2023");
    expect(yearRange({ start_year: 2026 })).toBe("2026");
  });
});

describe("plainText", () => {
  const block = (text: string) => ({
    _type: "block",
    children: [{ _type: "span", text }],
  });

  test("joins the text of portable text blocks", () => {
    expect(plainText([block("One."), block("Two.")])).toBe("One. Two.");
  });

  test("skips non-text blocks and empty values", () => {
    expect(plainText([{ _type: "image" }, block("Text.")])).toBe("Text.");
    expect(plainText(undefined)).toBe("");
  });
});

describe("formatDay", () => {
  test("writes day and short month, for rows under a year label", () => {
    expect(formatDay("2026-12-14T09:00:00Z")).toBe("14 Dec");
    expect(formatDay("2026-10-31T18:30:00Z")).toBe("1 Nov");
  });
});

describe("formatLongDate", () => {
  test("writes the month in full", () => {
    expect(formatLongDate("2026-08-20T09:00:00Z")).toBe("20 August 2026");
    expect(formatLongDate("2026-10-31T18:30:00Z")).toBe("1 November 2026");
  });
});
