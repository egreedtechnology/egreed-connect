import { test } from "node:test";
import assert from "node:assert/strict";
import { WEBHOOK_MAX_ATTEMPTS, retryDelayMs, shouldAutoRetry } from "./webhooks.server";

test("retry delays double from one minute", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(retryDelayMs), [60_000, 120_000, 240_000, 480_000, 960_000]);
  assert.equal(WEBHOOK_MAX_ATTEMPTS, 6);
});
test("automatic retries stop after six total attempts", () => {
  assert.equal(shouldAutoRetry(false, "session.revoked", 5), true);
  assert.equal(shouldAutoRetry(false, "session.revoked", 6), false);
});
test("test pings are never automatically retried", () => {
  assert.equal(shouldAutoRetry(false, "ping", 1), false);
});
test("successful deliveries do not schedule a retry", () => {
  assert.equal(shouldAutoRetry(true, "session.revoked", 1), false);
});
