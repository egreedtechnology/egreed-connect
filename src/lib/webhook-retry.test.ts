import { expect, test } from "bun:test";
import { WEBHOOK_MAX_ATTEMPTS, retryDelayMs } from "./webhooks.server";

test("retry delays double from one minute", () => {
  expect([1, 2, 3, 4, 5].map(retryDelayMs)).toEqual([60_000, 120_000, 240_000, 480_000, 960_000]);
  expect(WEBHOOK_MAX_ATTEMPTS).toBe(6);
});
