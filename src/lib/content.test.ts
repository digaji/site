import { expect, mock, test } from "bun:test";

const failure = new Error("D1 unavailable");
mock.module("emdash", () => ({
  getEmDashCollection: async () => ({
    entries: [],
    error: failure,
    cacheHint: { tags: ["posts"] },
  }),
  getEmDashEntry: async () => ({
    entry: undefined,
    error: failure,
    cacheHint: { tags: ["posts"] },
  }),
}));

const { getPost, getPosts } = await import("./content");

function fakeAstro() {
  const calls: unknown[] = [];
  return {
    calls,
    astro: {
      cache: { enabled: true, set: (v: unknown) => calls.push(v) },
      locals: {} as App.Locals,
    },
  };
}

test("a failed query renders empty and keeps the page out of the cache", async () => {
  const { astro, calls } = fakeAstro();
  const error = console.error;
  console.error = () => {};
  try {
    expect(await getPosts(astro as never, 3)).toEqual([]);
    expect(await getPost(astro as never, "x")).toBeUndefined();
  } finally {
    console.error = error;
  }
  expect(calls).toEqual([false, false]);
  expect(astro.locals.queryFailed).toBe(true);
});
