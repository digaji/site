import { expect, test } from "bun:test";

import { fittedWidth } from "./viewer-fit";

const room = { width: 1200, height: 800 };

test("a wide photo fills the room's width", () => {
  expect(fittedWidth({ width: 6000, height: 3000 }, room)).toBe(1200);
});

test("a tall photo is as wide as the room's height allows", () => {
  expect(fittedWidth({ width: 4000, height: 6000 }, room)).toBeCloseTo(533.33);
});
