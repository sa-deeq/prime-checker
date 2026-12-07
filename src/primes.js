"use strict";

/**
 * primes.js — dependency-free prime toolkit. Works with Number, BigInt, or numeric strings.
 *
 *   isPrime(n)            -> boolean
 *   checkPrime(n)         -> { prime, deterministic, method }
 *   nextPrime(n) / prevPrime(n)
 *   sieve(limit)          -> number[]   (all primes <= limit)
 *   primesInRange(a, b)   -> number[]   (segmented sieve)
 *   factorize(n)          -> [{ prime: bigint, exponent: number }]
 */

const SMALL_PRIMES = [
  2n,
  3n,
  5n,
  7n,
  11n,
  13n,
  17n,
  19n,
  23n,
  29n,
  31n,
  37n,
  41n,
];
// Bases 2..41 (the first 13 primes) are a proven deterministic set for every n below this bound.
const DETERMINISTIC_LIMIT = 3317044064679887385961981n;
// Extra bases used above the bound (probabilistic, error < 4^-32 in the worst case).
const EXTRA_BASES = [
  43n,
  47n,
  53n,
  59n,
  61n,
  67n,
  71n,
  73n,
  79n,
  83n,
  89n,
  97n,
  101n,
  103n,
  107n,
  109n,
  113n,
  127n,
  131n,
];

const MAX_SIEVE = 200_000_000;
const MAX_RANGE_WIDTH = 10_000_000;

/** Convert Number | BigInt | numeric string to BigInt, strictly. */
function toBigInt(value) {
  switch (typeof value) {
    case "bigint":
      return value;
    case "number":
      if (!Number.isInteger(value))
        throw new TypeError(`Expected an integer, got ${value}`);
      if (!Number.isSafeInteger(value)) {
        throw new RangeError(
          "Number is beyond the safe integer range; pass a BigInt or string",
        );
      }
      return BigInt(value);
    case "string": {
      const s = value.trim();
      if (!/^[+-]?\d+$/.test(s))
        throw new TypeError(`Not a valid integer: "${value}"`);
      return BigInt(s);
    }
    default:
      throw new TypeError(`Unsupported type: ${typeof value}`);
  }
}

function modPow(base, exp, mod) {
  let result = 1n;
  base %= mod;
  while (exp > 0n) {
    if (exp & 1n) result = (result * base) % mod;
    exp >>= 1n;
    base = (base * base) % mod;
  }
  return result;
}

function gcd(a, b) {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  while (b) [a, b] = [b, a % b];
  return a;
}

function bigSqrt(n) {
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  if (x === 0n) x = 1n;
  // Newton refinement (handles values beyond double precision).
  for (let i = 0; i < 200; i++) {
    const y = (x + n / x) >> 1n;
    if (y === x) break;
    x = y;
  }
  while (x * x > n) x--;
  while ((x + 1n) * (x + 1n) <= n) x++;
  return x;
}

/** Miller–Rabin round: true means "probably prime for this base". */
function passesBase(n, a, d, s) {
  let x = modPow(a, d, n);
  if (x === 1n || x === n - 1n) return true;
  for (let i = 1; i < s; i++) {
    x = (x * x) % n;
    if (x === n - 1n) return true;
    if (x === 1n) return false;
  }
  return false;
}

/**
 * Full primality result.
 * deterministic=true means the answer is mathematically proven (always the case below ~3.3e24,
 * and always when the answer is "composite").
 */
function checkPrime(input) {
  const n = toBigInt(input);
  if (n < 2n) return { prime: false, deterministic: true, method: "range" };

  for (const p of SMALL_PRIMES) {
    if (n === p)
      return { prime: true, deterministic: true, method: "small-prime" };
    if (n % p === 0n)
      return { prime: false, deterministic: true, method: "trial-division" };
  }
  if (n < 1681n) {
    // 41^2: no factor <= 41 means prime
    return { prime: true, deterministic: true, method: "trial-division" };
  }

  let d = n - 1n;
  let s = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    s++;
  }

  const deterministic = n < DETERMINISTIC_LIMIT;
  const bases = deterministic ? SMALL_PRIMES : SMALL_PRIMES.concat(EXTRA_BASES);
  for (const a of bases) {
    if (!passesBase(n, a, d, s))
      return { prime: false, deterministic: true, method: "miller-rabin" };
  }
  return { prime: true, deterministic, method: "miller-rabin" };
}

function isPrime(n) {
  return checkPrime(n).prime;
}

/** Smallest prime strictly greater than n. */
function nextPrime(input) {
  let n = toBigInt(input);
  if (n < 2n) return 2n;
  n += 1n;
  if (n === 2n) return 2n;
  if ((n & 1n) === 0n) n += 1n;
  while (!isPrime(n)) n += 2n;
  return n;
}

/** Largest prime strictly below n, or null if none exists. */
function prevPrime(input) {
  let n = toBigInt(input);
  if (n <= 2n) return null;
  n -= 1n;
  if (n === 2n) return 2n;
  if ((n & 1n) === 0n) n -= 1n;
  while (n >= 3n) {
    if (isPrime(n)) return n;
    n -= 2n;
  }
  return 2n;
}

/** Sieve of Eratosthenes, odds only. Returns all primes <= limit. */
function sieve(limit) {
  if (!Number.isInteger(limit)) throw new TypeError("limit must be an integer");
  if (limit > MAX_SIEVE) throw new RangeError(`limit exceeds ${MAX_SIEVE}`);
  if (limit < 2) return [];
  const size = (limit - 1) >> 1; // index i represents 2i + 3
  const composite = new Uint8Array(size);
  for (let i = 0; ; i++) {
    const p = 2 * i + 3;
    const start = (p * p - 3) >> 1;
    if (start >= size) break;
    if (composite[i]) continue;
    for (let j = start; j < size; j += p) composite[j] = 1;
  }
  const primes = [2];
  for (let i = 0; i < size; i++) if (!composite[i]) primes.push(2 * i + 3);
  return primes;
}

/** All primes in [from, to] using a segmented sieve. Range width is capped. */
function primesInRange(from, to) {
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to)) {
    throw new TypeError("from and to must be safe integers");
  }
  if (to < from) return [];
  if (to - from > MAX_RANGE_WIDTH)
    throw new RangeError(`Range wider than ${MAX_RANGE_WIDTH}`);
  const lo = Math.max(from, 2);
  if (to < lo) return [];

  const base = sieve(Math.floor(Math.sqrt(to)) + 1);
  const flags = new Uint8Array(to - lo + 1).fill(1);
  for (const p of base) {
    if (p * p > to) break;
    let m = Math.max(p * p, Math.ceil(lo / p) * p);
    for (; m <= to; m += p) flags[m - lo] = 0;
  }
  const out = [];
  for (let i = 0; i < flags.length; i++) if (flags[i]) out.push(lo + i);
  return out;
}

/** Brent's variant of Pollard's rho. Returns a nontrivial factor of composite n. */
function pollardRho(n, maxIterations) {
  if ((n & 1n) === 0n) return 2n;
  let budget = maxIterations;
  for (let c = 1n; ; c++) {
    let y = 2n,
      x = 2n,
      g = 1n,
      q = 1n,
      ys = 2n;
    let r = 1;
    const m = 128;
    const f = (v) => (v * v + c) % n;
    do {
      x = y;
      for (let i = 0; i < r; i++) y = f(y);
      let k = 0;
      do {
        ys = y;
        const lim = Math.min(m, r - k);
        for (let i = 0; i < lim; i++) {
          y = f(y);
          const diff = x > y ? x - y : y - x;
          q = (q * diff) % n;
        }
        g = gcd(q, n);
        k += m;
        budget -= lim;
        if (budget <= 0)
          throw new RangeError("Factorization exceeded its work budget");
      } while (k < r && g === 1n);
      r *= 2;
    } while (g === 1n);

    if (g === n) {
      do {
        ys = f(ys);
        g = gcd(x > ys ? x - ys : ys - x, n);
      } while (g === 1n);
    }
    if (g !== n) return g;
  }
}

/**
 * Prime factorization. Returns [{ prime, exponent }] sorted ascending.
 * 0, 1 and negatives have no prime factorization and throw RangeError.
 * options.maxIterations bounds Pollard rho work (default 20 million steps).
 */
function factorize(input, { maxIterations = 20_000_000 } = {}) {
  let n = toBigInt(input);
  if (n < 2n) throw new RangeError("Only integers >= 2 can be factorized");

  const counts = new Map();
  const add = (p) => counts.set(p, (counts.get(p) || 0) + 1);

  for (const p of sieve(10_000)) {
    const bp = BigInt(p);
    if (bp * bp > n) break;
    while (n % bp === 0n) {
      add(bp);
      n /= bp;
    }
  }

  const stack = n > 1n ? [n] : [];
  while (stack.length) {
    const m = stack.pop();
    if (m === 1n) continue;
    if (isPrime(m)) {
      add(m);
      continue;
    }
    const root = bigSqrt(m);
    if (root * root === m) {
      stack.push(root, root);
      continue;
    }
    const f = pollardRho(m, maxIterations);
    stack.push(f, m / f);
  }

  return [...counts.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([prime, exponent]) => ({ prime, exponent }));
}

module.exports = {
  toBigInt,
  isPrime,
  checkPrime,
  nextPrime,
  prevPrime,
  sieve,
  primesInRange,
  factorize,
  MAX_SIEVE,
  MAX_RANGE_WIDTH,
};
