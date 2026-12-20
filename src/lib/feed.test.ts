import { describe, expect, test } from "bun:test";

import { feedHtml, xmlEscape } from "./feed";

const origin = "https://jasonjw.com";

describe("feedHtml", () => {
  test("makes root-relative links and image sources absolute", () => {
    expect(
      feedHtml(
        '<a href="/writing/x">x</a><a href="https://a.b/">y</a>',
        origin,
      ),
    ).toBe(
      '<a href="https://jasonjw.com/writing/x">x</a><a href="https://a.b/">y</a>',
    );
    expect(
      feedHtml(
        '<img src="/_image?w=1" srcset="/_image?w=240 240w, /_image?w=480 480w">',
        origin,
      ),
    ).toBe(
      '<img src="https://jasonjw.com/_image?w=1" srcset="https://jasonjw.com/_image?w=240 240w, https://jasonjw.com/_image?w=480 480w">',
    );
  });

  test("drops scripts, styles and inline style attributes", () => {
    expect(
      feedHtml(
        '<p>a</p><script type="module">x()</script><style>p{}</style><img style="background: url(&quot;data:x&quot;)" alt="">',
        origin,
      ),
    ).toBe('<p>a</p><img alt="">');
  });
});

describe("xmlEscape", () => {
  test("escapes the five XML entities", () => {
    expect(xmlEscape(`a & <b> "c" 'd'`)).toBe(
      "a &amp; &lt;b&gt; &quot;c&quot; &apos;d&apos;",
    );
  });
});
