// The underscore keeps Astro from serving this file as a page.
import { expect, mock, test } from "bun:test";

import { GET as robots } from "./robots.txt";
import { GET as sitemap } from "./sitemap-pages.xml";

test.each([
  ["robots.txt", robots, "Sitemap: https://jasonjw.com/sitemap-pages.xml"],
  ["sitemap-pages.xml", sitemap, "<loc>https://jasonjw.com/work</loc>"],
])("%s is cached at the edge for a day", async (_name, get, line) => {
  const set = mock();
  const site = new URL("https://jasonjw.com");
  const response = await get({
    site,
    url: site,
    cache: { enabled: true, set },
  } as never);
  expect(await response.text()).toContain(line);
  expect(set).toHaveBeenCalledWith({ maxAge: 86400 });
});
