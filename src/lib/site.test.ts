import { describe, expect, test } from "bun:test";

import { currentNav, pageTitle } from "./site";

describe("currentNav", () => {
  test("matches a section and the pages under it", () => {
    expect(currentNav("/work")?.label).toBe("Work");
    expect(currentNav("/writing/some-post")?.label).toBe("Writing");
    expect(currentNav("/photos/devfest/")?.label).toBe("Photos");
  });

  test("the home page is Home; unknown paths match nothing", () => {
    expect(currentNav("/")?.label).toBe("Home");
    expect(currentNav("/nope")).toBeUndefined();
  });
});

describe("pageTitle", () => {
  test("puts the short name before the page's own title", () => {
    expect(pageTitle("Work")).toBe("Jason Jeremy - Work");
    expect(pageTitle("A post about maps")).toBe(
      "Jason Jeremy - A post about maps",
    );
  });

  test("the home page, which has no title of its own, is Home", () => {
    expect(pageTitle()).toBe("Jason Jeremy - Home");
  });
});
