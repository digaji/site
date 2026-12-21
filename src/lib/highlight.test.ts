import { describe, expect, test } from "bun:test";

import { highlight } from "./highlight";

describe("highlight", async () => {
  test("renders a known language in the light and dark themes", async () => {
    const html = await highlight("const a = 1;", "ts");
    expect(html).toStartWith("<pre");
    expect(html).toContain("github-light");
    expect(html).toContain("color:light-dark(");
  });

  test.each([
    "ts",
    "typescript",
    "js",
    "javascript",
    "tsx",
    "jsx",
    "json",
    "bash",
    "sh",
    "python",
    "py",
    "kotlin",
    "sql",
    "html",
    "css",
    "yaml",
    "yml",
    "md",
    "markdown",
    "diff",
  ])("knows %s", async (lang) => {
    expect(await highlight("x", lang)).toStartWith("<pre");
  });

  test("returns undefined for a language outside the list", async () => {
    expect(
      await highlight("IDENTIFICATION DIVISION.", "cobol"),
    ).toBeUndefined();
  });

  test("escapes the code", async () => {
    const html = await highlight("</script><b>", "ts");
    expect(html).not.toContain("</script>");
    expect(html).not.toContain("<b>");
  });
});
