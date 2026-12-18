import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_API_BODY_BYTES, secureResponse, validateApiRequest } from "./transport-security";

test("API rejects oversized bodies even without a length header", async () => {
  const request = new Request("https://id.egreedtech.org/api/public/oauth/token", { method: "POST", body: "x".repeat(MAX_API_BODY_BYTES + 1) });
  assert.equal((await validateApiRequest(request))?.status, 413);
  assert.equal(await validateApiRequest(new Request(request.url, { method: "POST", body: "grant_type=client_credentials" })), null);
});
test("API refuses insecure transport except local development", async () => {
  assert.equal((await validateApiRequest(new Request("http://id.egreedtech.org/api/public/v1/me")))?.status, 400);
  assert.equal(await validateApiRequest(new Request("http://localhost:8080/api/public/v1/me")), null);
});
test("sensitive responses cannot be cached or sniffed", () => {
  const response = secureResponse(Response.json({ ok: true }), new Request("https://id.egreedtech.org/api/public/v1/me"));
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("strict-transport-security"), "max-age=31536000");
  assert.match(response.headers.get("x-request-id") ?? "", /^[a-f0-9-]{36}$/);
});