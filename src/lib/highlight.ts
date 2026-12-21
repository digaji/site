// Syntax highlighting for code blocks, limited to a short list of languages
// so the Worker doesn't carry every Shiki grammar. Uses the JavaScript regex
// engine (no WebAssembly). Other languages render as plain code.
import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

// Loaded on the first code block, so pages without one never parse a grammar.
let highlighter: Promise<HighlighterCore> | undefined;

/** The code as highlighted HTML (a <pre>), or undefined for a language
 * outside the list. */
export async function highlight(code: string, lang: string) {
  highlighter ??= createHighlighterCore({
    themes: [
      import("@shikijs/themes/github-light"),
      import("@shikijs/themes/github-dark"),
    ],
    langs: [
      import("@shikijs/langs/css"),
      import("@shikijs/langs/diff"),
      import("@shikijs/langs/html"),
      import("@shikijs/langs/javascript"),
      import("@shikijs/langs/json"),
      import("@shikijs/langs/jsx"),
      import("@shikijs/langs/kotlin"),
      import("@shikijs/langs/markdown"),
      import("@shikijs/langs/python"),
      import("@shikijs/langs/shellscript"),
      import("@shikijs/langs/sql"),
      import("@shikijs/langs/tsx"),
      import("@shikijs/langs/typescript"),
      import("@shikijs/langs/yaml"),
    ],
    engine: createJavaScriptRegexEngine(),
  });
  const shiki = await highlighter;
  if (!shiki.getLoadedLanguages().includes(lang)) return undefined;
  return shiki.codeToHtml(code, {
    lang,
    themes: { light: "github-light", dark: "github-dark" },
    // One colour per theme in each token's style; the page's colour scheme
    // (system or the header button) picks.
    defaultColor: "light-dark()",
  });
}
