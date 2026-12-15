import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { test, type TestContext } from "node:test";
import { createApp } from "../src/app.js";
import type { ContentRepository } from "../src/content-repository.js";
import { SupabaseContentRepository } from "../src/supabase-repository.js";

const config = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
const path = "/api/cron/check-tours";
const apiToken = "test-frontend-token", cronSecret = "test-cron-secret";

async function serve(t: TestContext, repository: ContentRepository, secret?: string) {
  const server = createApp(repository, { apiToken, cronSecret: secret }).listen(0, "127.0.0.1");
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return (authorization?: string) => fetch(`http://127.0.0.1:${address.port}${path}`, {
    headers: authorization ? { Authorization: authorization } : {},
  });
}

test("the scheduled route performs one uncached Supabase tour read per authorized request", async t => {
  assert.deepEqual(config.crons, [{ path, schedule: "0 6 * * *" }]);
  const info = t.mock.method(console, "info", () => {});
  const warn = t.mock.method(console, "warn", () => {});
  const error = t.mock.method(console, "error", () => {});
  const origin = "https://example.supabase.co", secretKey = "sb_secret_test_key";
  const tourId = "private-test-tour", diagnostic = "private upstream diagnostic";
  let mode: "row" | "empty" | "error" | "timeout" = "row";
  let reads = 0, timedOut = false;
  const repository = new SupabaseContentRepository({
    origin, secretKey, timeoutMs: 50, cacheMs: 300000, mediaDirectory: new URL("./", import.meta.url),
  }, async (input, init) => {
    reads++;
    const url = new URL(String(input));
    assert.equal(url.origin + url.pathname, origin + "/rest/v1/content_pages");
    assert.deepEqual(Object.fromEntries(url.searchParams), { select: "id", page_type: "eq.tour", published: "eq.true", limit: "1" });
    assert.equal(init?.method, "GET");
    assert.equal(init.cache, "no-store");
    assert.equal(new Headers(init.headers).get("apikey"), secretKey);
    assert.equal(new Headers(init.headers).get("authorization"), null);
    if (mode === "timeout") {
      const signal = init.signal!;
      await new Promise<void>(resolve => signal.addEventListener("abort", () => resolve(), { once: true }));
      timedOut = signal.aborted;
      signal.throwIfAborted();
    }
    if (mode === "error") return new Response(diagnostic, { status: 500 });
    return Response.json(mode === "empty" ? [] : [{ id: tourId }]);
  });
  const check = await serve(t, repository, cronSecret);
  for (const header of [undefined, "Bearer wrong", `Bearer ${apiToken}`, `bearer ${cronSecret}`, `Bearer  ${cronSecret}`]) {
    const response = await check(header);
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  const unconfigured = await serve(t, repository);
  assert.equal((await unconfigured("Bearer undefined")).status, 401);
  assert.equal(reads, 0);

  for (const scenario of ["row", "empty", "error", "timeout"] as const) {
    mode = scenario;
    const response = await check(`Bearer ${cronSecret}`);
    const success = scenario === "row" || scenario === "empty";
    assert.equal(response.status, success ? 200 : 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { status: success ? "ok" : "unavailable" });
  }
  assert.equal(reads, 4);
  assert.ok(timedOut);
  const logs = [...info.mock.calls, ...warn.mock.calls, ...error.mock.calls];
  assert.ok(info.mock.calls.some(call => call.arguments[1].outcome === "database reachable, no tours returned"));
  assert.equal(logs.length, 10);
  for (const { arguments: [event, fields] } of logs) {
    assert.equal(event, "check-tours");
    assert.ok(Number.isFinite(fields.durationMs) && fields.durationMs >= 0);
  }
  const logged = JSON.stringify(logs.map(call => call.arguments));
  for (const privateValue of [tourId, diagnostic, cronSecret, apiToken, secretKey]) assert.ok(!logged.includes(privateValue));
});

test("a files-only repository cannot satisfy the tour database check", async t => {
  let reads = 0;
  const check = await serve(t, { async getPublicContent() { reads++; throw Error(); } }, cronSecret);
  assert.equal((await check(`Bearer ${cronSecret}`)).status, 503);
  assert.equal(reads, 0);
});
