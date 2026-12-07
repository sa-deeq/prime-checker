"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/server");

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = createApp().listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

const get = async (url) => {
  const res = await fetch(base + url);
  return { status: res.status, body: await res.json() };
};
const post = async (url, payload, raw = false) => {
  const res = await fetch(base + url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: raw ? payload : JSON.stringify(payload),
  });
  return { status: res.status, body: await res.json() };
};

test("health", async () => {
  assert.deepEqual(await get("/api/health"), {
    status: 200,
    body: { status: "ok" },
  });
});

test("is-prime", async () => {
  const a = await get("/api/is-prime/97");
  assert.equal(a.status, 200);
  assert.equal(a.body.isPrime, true);
  assert.equal(a.body.certainty, "proven");

  const b = await get("/api/is-prime/561");
  assert.equal(b.body.isPrime, false);

  const c = await get("/api/is-prime/170141183460469231731687303715884105727");
  assert.equal(c.body.isPrime, true);
  assert.equal(c.body.certainty, "probable");

  assert.equal((await get("/api/is-prime/-7")).body.isPrime, false);
  assert.equal((await get("/api/is-prime/abc")).status, 400);
  assert.equal((await get("/api/is-prime/" + "9".repeat(1001))).status, 400);
});

test("batch", async () => {
  const r = await post("/api/is-prime/batch", {
    numbers: [2, "15", "x", 7919],
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.count, 4);
  assert.equal(r.body.results[0].isPrime, true);
  assert.equal(r.body.results[1].isPrime, false);
  assert.ok(r.body.results[2].error);
  assert.equal(r.body.results[3].isPrime, true);

  assert.equal(
    (await post("/api/is-prime/batch", { numbers: [] })).status,
    400,
  );
  assert.equal((await post("/api/is-prime/batch", {})).status, 400);
  assert.equal((await post("/api/is-prime/batch", "{bad", true)).status, 400);
  assert.equal(
    (await post("/api/is-prime/batch", { numbers: Array(101).fill(1) })).status,
    400,
  );
});

test("next / prev prime", async () => {
  assert.equal((await get("/api/next-prime/100")).body.nextPrime, "101");
  assert.equal((await get("/api/prev-prime/100")).body.prevPrime, "97");
  assert.equal((await get("/api/prev-prime/2")).body.prevPrime, null);
});

test("factorize", async () => {
  const r = await get("/api/factorize/360");
  assert.equal(r.body.expression, "2^3 × 3^2 × 5");
  assert.equal(r.body.isPrime, false);
  assert.equal((await get("/api/factorize/97")).body.isPrime, true);
  assert.equal((await get("/api/factorize/1")).status, 400);
  assert.equal((await get("/api/factorize/" + "9".repeat(41))).status, 400);
});

test("primes range", async () => {
  const r = await get("/api/primes?from=10&to=50");
  assert.deepEqual(r.body.primes, [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]);
  assert.equal(r.body.count, 11);
  assert.equal((await get("/api/primes?from=10")).status, 400);
  assert.equal((await get("/api/primes?from=50&to=10")).status, 400);
  assert.equal((await get("/api/primes?from=0&to=999999999")).status, 400);
  assert.equal((await get("/api/primes?to=100&limit=5")).body.truncated, true);
});

test("unknown API route returns JSON 404", async () => {
  assert.equal((await get("/api/nope")).status, 404);
});
