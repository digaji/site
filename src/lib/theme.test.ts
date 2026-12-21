import { describe, expect, test } from "bun:test";

import { nextTheme, storedTheme } from "./theme";

describe("storedTheme", () => {
  test("accepts only light or dark", () => {
    expect(storedTheme("light")).toBe("light");
    expect(storedTheme("dark")).toBe("dark");
    expect(storedTheme(null)).toBeUndefined();
    expect(storedTheme("sepia")).toBeUndefined();
  });
});

describe("nextTheme", () => {
  test("flips the theme on screen", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });
});
