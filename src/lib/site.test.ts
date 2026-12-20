import { describe, expect, test } from "bun:test";

import { currentNav } from "./site";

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
