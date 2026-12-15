/** Hash an arbitrary seed (string or number) to a uint32 (xmur3-style). */
export function hashSeed(seed: string | number): number {
  const str = String(seed);
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** mulberry32 step. Pure: returns [value in [0,1), next state]. */
export function mulberry32(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

/** Small standalone PRNG (the simulation keeps its state inside its snapshot buffer instead). */
export class Rng {
  state: number;
  constructor(seed: string | number) {
    this.state = hashSeed(seed);
  }
  next(): number {
    const [v, s] = mulberry32(this.state);
    this.state = s;
    return v;
  }
}
