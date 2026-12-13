// Ashen Banner — deterministic randomness (mulberry32).
// One job: every die roll in the game comes from a seed, so the same seed
// always plays the same battle. Screenshots and replays depend on it.

/** A small fast seeded PRNG. `seed` is any 32-bit integer. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roll helpers bound to one PRNG instance. */
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    /** Float in [0, 1). */
    next,
    /** Integer in [min, max] inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with probability `p` (0..1). */
    chance(p) {
      return next() < p;
    },
    /** Pick one element of `arr`. */
    pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    },
    /** A new array with `arr` shuffled (Fisher-Yates). */
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}
