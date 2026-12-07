"use strict";
require("dotenv").config();

const path = require("node:path");
const express = require("express");
const primes = require("./primes");

const MAX_DIGITS = 1000; // primality / next / prev
const MAX_FACTOR_DIGITS = 40; // factorization is much more expensive
const MAX_BATCH = 100;

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Parse an integer from a string/number, enforcing a digit limit. Returns BigInt. */
function parseInteger(raw, name, maxDigits = MAX_DIGITS) {
  if (typeof raw === "number") {
    if (!Number.isSafeInteger(raw)) {
      throw new ApiError(
        400,
        `${name} must be a safe integer; send large values as strings`,
      );
    }
    raw = String(raw);
  }
  if (typeof raw !== "string" || !/^[+-]?\d+$/.test(raw.trim())) {
    throw new ApiError(400, `${name} must be an integer`);
  }
  const digits = raw
    .trim()
    .replace(/^[+-]/, "")
    .replace(/^0+(?=\d)/, "");
  if (digits.length > maxDigits) {
    throw new ApiError(400, `${name} has more than ${maxDigits} digits`);
  }
  return primes.toBigInt(raw);
}

function parseSafeNumber(raw, name) {
  const n = parseInteger(raw, name, 16);
  if (
    n > BigInt(Number.MAX_SAFE_INTEGER) ||
    n < BigInt(Number.MIN_SAFE_INTEGER)
  ) {
    throw new ApiError(400, `${name} is outside the safe integer range`);
  }
  return Number(n);
}

function primalityPayload(n) {
  const r = primes.checkPrime(n);
  return {
    input: n.toString(),
    isPrime: r.prime,
    certainty: r.deterministic ? "proven" : "probable",
    method: r.method,
  };
}

function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));
  app.use(express.static(path.join(__dirname, "..", "public")));

  app.get("/api/health", (req, res) => res.json({ status: "ok" }));

  app.get("/api/is-prime/:n", (req, res) => {
    res.json(primalityPayload(parseInteger(req.params.n, "n")));
  });

  app.post("/api/is-prime/batch", (req, res) => {
    const list = req.body && req.body.numbers;
    if (!Array.isArray(list) || list.length === 0) {
      throw new ApiError(
        400,
        'Body must be { "numbers": [ ... ] } with at least one entry',
      );
    }
    if (list.length > MAX_BATCH)
      throw new ApiError(400, `At most ${MAX_BATCH} numbers per request`);
    // Per-item errors are reported inline so one bad entry does not fail the batch.
    const results = list.map((item) => {
      try {
        return primalityPayload(parseInteger(item, "number"));
      } catch (err) {
        if (err instanceof ApiError)
          return { input: String(item), error: err.message };
        throw err;
      }
    });
    res.json({ count: results.length, results });
  });

  app.get("/api/next-prime/:n", (req, res) => {
    const n = parseInteger(req.params.n, "n");
    res.json({
      input: n.toString(),
      nextPrime: primes.nextPrime(n).toString(),
    });
  });

  app.get("/api/prev-prime/:n", (req, res) => {
    const n = parseInteger(req.params.n, "n");
    const p = primes.prevPrime(n);
    res.json({
      input: n.toString(),
      prevPrime: p === null ? null : p.toString(),
    });
  });

  app.get("/api/factorize/:n", (req, res) => {
    const n = parseInteger(req.params.n, "n", MAX_FACTOR_DIGITS);
    if (n < 2n) throw new ApiError(400, "n must be >= 2 to factorize");
    let factors;
    try {
      factors = primes.factorize(n, { maxIterations: 5_000_000 });
    } catch (err) {
      if (err instanceof RangeError)
        throw new ApiError(422, "This number is too hard to factorize here");
      throw err;
    }
    res.json({
      input: n.toString(),
      isPrime: factors.length === 1 && factors[0].exponent === 1,
      factors: factors.map((f) => ({
        prime: f.prime.toString(),
        exponent: f.exponent,
      })),
      expression: factors
        .map((f) =>
          f.exponent > 1 ? `${f.prime}^${f.exponent}` : `${f.prime}`,
        )
        .join(" × "),
    });
  });

  app.get("/api/primes", (req, res) => {
    const from =
      req.query.from === undefined
        ? 2
        : parseSafeNumber(req.query.from, "from");
    if (req.query.to === undefined)
      throw new ApiError(400, 'Query parameter "to" is required');
    const to = parseSafeNumber(req.query.to, "to");
    if (to < from) throw new ApiError(400, '"to" must be >= "from"');
    if (to - from > primes.MAX_RANGE_WIDTH) {
      throw new ApiError(
        400,
        `Range may not be wider than ${primes.MAX_RANGE_WIDTH}`,
      );
    }
    const list = primes.primesInRange(from, to);
    const limit = Math.min(
      Number.parseInt(req.query.limit, 10) || 10_000,
      100_000,
    );
    res.json({
      from,
      to,
      count: list.length,
      truncated: list.length > limit,
      primes: list.slice(0, limit),
    });
  });

  app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ApiError)
      return res.status(err.status).json({ error: err.message });
    if (err.type === "entity.parse.failed")
      return res.status(400).json({ error: "Invalid JSON body" });
    if (err.type === "entity.too.large")
      return res.status(413).json({ error: "Body too large" });
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createApp().listen(port, () =>
    console.log(`Prime checker running on http://localhost:${port}`),
  );
}

module.exports = { createApp };
