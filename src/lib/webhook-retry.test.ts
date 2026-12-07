import { test } from "node:test";
import assert from "node:assert/strict";
import { WEBHOOK_MAX_ATTEMPTS, retryDelayMs } from "./webhooks.server";

test("retry delays double from one minute", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(retryDelayMs), [60_000, 120_000, 240_000, 480_000, 960_000]);
  assert.equal(WEBHOOK_MAX_ATTEMPTS, 6);
});
