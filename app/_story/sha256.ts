/**
 * SHA-256, synchronous. WebCrypto's version is async and missing on plain
 * http, and the pattern has to redraw on the same frame as a keystroke.
 */
const K = new Uint32Array(64);
const H0 = new Uint32Array(8);

{
  // The constants are the fractional parts of roots of the first 64 primes.
  const frac = (x: number) => ((x - Math.floor(x)) * 2 ** 32) >>> 0;
  let n = 2;
  let i = 0;
  while (i < 64) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
    if (prime) {
      if (i < 8) H0[i] = frac(Math.sqrt(n));
      K[i++] = frac(Math.cbrt(n));
    }
    n++;
  }
}

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function sha256(text: string): Uint8Array {
  const src = new TextEncoder().encode(text);
  const padded = new Uint8Array(((src.length + 72) >> 6) << 6);
  padded.set(src);
  padded[src.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 4, src.length * 8);

  const h = Uint32Array.from(H0);
  const w = new Uint32Array(64);

  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15];
      const b = w[i - 2];
      const s0 = rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3);
      const s1 = rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10);
      w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }
    const v = Array.from(h);
    for (let i = 0; i < 64; i++) {
      const [a, b, c, d, e, f, g, hh] = v;
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      v[7] = g; v[6] = f; v[5] = e; v[4] = (d + t1) | 0;
      v[3] = c; v[2] = b; v[1] = a; v[0] = (t1 + t2) | 0;
    }
    for (let i = 0; i < 8; i++) h[i] += v[i];
  }

  const out = new Uint8Array(32);
  const dv = new DataView(out.buffer);
  h.forEach((x, i) => dv.setUint32(i * 4, x));
  return out;
}

export const toHex = (b: Uint8Array) =>
  Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

/** The 256 bits, most significant first. */
export const toBits = (b: Uint8Array) =>
  Array.from({ length: 256 }, (_, i) => (b[i >> 3] >> (7 - (i & 7))) & 1);
