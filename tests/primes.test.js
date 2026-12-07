"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../src/primes");

test("isPrime agrees with a naive check for 0..20000", () => {
  const naive = (n) => {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
    return true;
  };
  for (let n = -5; n <= 20000; n++)
    assert.equal(P.isPrime(n), naive(n), `n=${n}`);
});

test("accepts Number, BigInt and string inputs", () => {
  assert.equal(P.isPrime(97), true);
  assert.equal(P.isPrime(97n), true);
  assert.equal(P.isPrime(" 97 "), true);
  assert.equal(P.isPrime("-7"), false);
});

test("rejects invalid input", () => {
  assert.throws(() => P.isPrime(1.5), TypeError);
  assert.throws(() => P.isPrime("abc"), TypeError);
  assert.throws(() => P.isPrime("12e3"), TypeError);
  assert.throws(() => P.isPrime(null), TypeError);
  assert.throws(() => P.isPrime(2 ** 60), RangeError);
});

test("Carmichael numbers and strong pseudoprimes are composite", () => {
  for (const n of [
    561n,
    1105n,
    1729n,
    2465n,
    6601n,
    8911n,
    41041n,
    825265n,
    3215031751n,
    3825123056546413051n,
    318665857834031151167461n,
    3317044064679887385961981n,
  ]) {
    assert.equal(P.isPrime(n), false, `n=${n}`);
  }
});

test("large known primes", () => {
  assert.equal(P.isPrime(2n ** 61n - 1n), true);
  assert.equal(P.isPrime(2n ** 89n - 1n), true);
  assert.equal(P.isPrime(2n ** 127n - 1n), true);
  assert.equal(P.isPrime(18446744073709551557n), true); // largest prime below 2^64
  assert.equal(P.isPrime(2n ** 128n + 1n), false);
  assert.equal(P.isPrime(2n ** 67n - 1n), false); // famous Cole factorization
});

test("checkPrime reports determinism", () => {
  assert.deepEqual(P.checkPrime(97), {
    prime: true,
    deterministic: true,
    method: "trial-division",
  });
  assert.equal(P.checkPrime(2n ** 127n - 1n).deterministic, false); // above proven bound
  assert.equal(P.checkPrime(2n ** 61n - 1n).deterministic, true);
  assert.equal(P.checkPrime(2n ** 128n + 1n).deterministic, true); // composites are always certain
});

test("nextPrime / prevPrime", () => {
  assert.equal(P.nextPrime(-10), 2n);
  assert.equal(P.nextPrime(0), 2n);
  assert.equal(P.nextPrime(1), 2n);
  assert.equal(P.nextPrime(2), 3n);
  assert.equal(P.nextPrime(13), 17n);
  assert.equal(P.nextPrime(100), 101n);
  assert.equal(P.nextPrime(2n ** 64n), 18446744073709551629n);
  assert.equal(P.prevPrime(2), null);
  assert.equal(P.prevPrime(3), 2n);
  assert.equal(P.prevPrime(100), 97n);
  assert.equal(P.prevPrime(18446744073709551629n), 18446744073709551557n);
});

test("sieve counts match known pi(x) values", () => {
  assert.deepEqual(P.sieve(1), []);
  assert.deepEqual(P.sieve(2), [2]);
  assert.deepEqual(P.sieve(30), [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
  assert.equal(P.sieve(100).length, 25);
  assert.equal(P.sieve(1_000_000).length, 78498);
  assert.equal(P.sieve(10_000_000).length, 664579);
});

test("primesInRange matches the plain sieve", () => {
  const full = P.sieve(50_000);
  for (const [a, b] of [
    [0, 50],
    [10, 10],
    [11, 11],
    [90, 100],
    [1000, 5000],
    [49_000, 50_000],
  ]) {
    assert.deepEqual(
      P.primesInRange(a, b),
      full.filter((p) => p >= a && p <= b),
      `${a}..${b}`,
    );
  }
  assert.deepEqual(P.primesInRange(10, 5), []);
  assert.deepEqual(P.primesInRange(-10, 1), []);
  assert.throws(() => P.primesInRange(0, 50_000_000), RangeError);
});

test("primesInRange works at high offsets", () => {
  const lo = 1_000_000_000_000;
  const found = P.primesInRange(lo, lo + 100);
  assert.deepEqual(
    found,
    [1000000000039, 1000000000061, 1000000000063, 1000000000091],
  );
  for (const p of found) assert.equal(P.isPrime(p), true);
});

const product = (f) =>
  f.reduce((acc, { prime, exponent }) => acc * prime ** BigInt(exponent), 1n);

test("factorize small and structured numbers", () => {
  assert.deepEqual(P.factorize(2), [{ prime: 2n, exponent: 1 }]);
  assert.deepEqual(P.factorize(360), [
    { prime: 2n, exponent: 3 },
    { prime: 3n, exponent: 2 },
    { prime: 5n, exponent: 1 },
  ]);
  assert.deepEqual(P.factorize(97), [{ prime: 97n, exponent: 1 }]);
  assert.deepEqual(P.factorize(2n ** 40n), [{ prime: 2n, exponent: 40 }]);
});

test("factorize large semiprimes and perfect powers", () => {
  const a = 1000000007n,
    b = 998244353n;
  assert.deepEqual(P.factorize(a * b), [
    { prime: b, exponent: 1 },
    { prime: a, exponent: 1 },
  ]);

  const p = 4294967311n,
    q = 4294967357n; // primes just above 2^32
  assert.deepEqual(P.factorize(p * q), [
    { prime: p, exponent: 1 },
    { prime: q, exponent: 1 },
  ]);

  assert.deepEqual(P.factorize(a ** 3n), [{ prime: a, exponent: 3 }]);
  assert.deepEqual(P.factorize((a * b) ** 2n), [
    { prime: b, exponent: 2 },
    { prime: a, exponent: 2 },
  ]);
});

test("factorize round-trips for many numbers", () => {
  for (let n = 2n; n < 5000n; n++) assert.equal(product(P.factorize(n)), n);
  for (const n of [
    600851475143n,
    123456789012345678n,
    2n ** 64n - 1n,
    2n ** 67n - 1n,
  ]) {
    const f = P.factorize(n);
    assert.equal(product(f), n);
    for (const { prime } of f) assert.equal(P.isPrime(prime), true);
  }
});

test("factorize known results", () => {
  assert.deepEqual(
    P.factorize(600851475143n).map((f) => f.prime),
    [71n, 839n, 1471n, 6857n],
  );
  assert.deepEqual(
    P.factorize(2n ** 67n - 1n).map((f) => f.prime),
    [193707721n, 761838257287n],
  );
});

test("factorize rejects numbers without a factorization and enforces a work budget", () => {
  for (const bad of [0, 1, -12])
    assert.throws(() => P.factorize(bad), RangeError);
  const hard = 1000000000039n * 1000000000061n;
  assert.throws(() => P.factorize(hard, { maxIterations: 100 }), RangeError);
});
