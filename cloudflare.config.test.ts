import { expect, test } from "bun:test";

import config from "./cloudflare.config";

test("declares the D1 and R2 bindings EmDash uses", () => {
  expect(config.worker.env).toHaveProperty("DB");
  expect(config.worker.env).toHaveProperty("MEDIA");
});
