// A small LZMA decoder for ZIP method 14, after the public-domain LzmaSpec reference by Igor Pavlov.
// ZIP's LZMA data is: 2 bytes version, 2 bytes properties size (5), 5 bytes properties, then the raw stream.

class RangeDecoder {
  pos = 0;
  range = 0xffffffff;
  code = 0;
  bad = false;
  input: Uint8Array;
  constructor(input: Uint8Array) {
    this.input = input;
    if (this.next() !== 0) this.bad = true;
    for (let i = 0; i < 4; i++) this.code = ((this.code << 8) | this.next()) >>> 0;
  }
  next(): number {
    if (this.pos >= this.input.length) { this.bad = true; return 0; }
    return this.input[this.pos++];
  }
  normalize() {
    if (this.range < 0x1000000) {
      this.range = (this.range << 8) >>> 0;
      this.code = ((this.code << 8) | this.next()) >>> 0;
    }
  }
  bit(p: Uint16Array, i: number): number {
    const bound = (this.range >>> 11) * p[i];
    let b: number;
    if (this.code < bound) {
      p[i] += (2048 - p[i]) >>> 5;
      this.range = bound >>> 0;
      b = 0;
    } else {
      p[i] -= p[i] >>> 5;
      this.code = (this.code - bound) >>> 0;
      this.range = (this.range - bound) >>> 0;
      b = 1;
    }
    this.normalize();
    return b;
  }
  direct(n: number): number {
    let res = 0;
    for (; n > 0; n--) {
      this.range >>>= 1;
      let t = 0;
      if (this.code >= this.range) { this.code = (this.code - this.range) >>> 0; t = 1; }
      this.normalize();
      res = ((res << 1) | t) >>> 0;
    }
    return res;
  }
  tree(p: Uint16Array, base: number, bits: number): number {
    let m = 1;
    for (let i = 0; i < bits; i++) m = (m << 1) + this.bit(p, base + m);
    return m - (1 << bits);
  }
  reverse(p: Uint16Array, base: number, bits: number): number {
    let m = 1;
    let sym = 0;
    for (let i = 0; i < bits; i++) {
      const b = this.bit(p, base + m);
      m = (m << 1) + b;
      sym |= b << i;
    }
    return sym;
  }
}

const probs = (n: number) => new Uint16Array(n).fill(1024);

class LenDecoder {
  choice = probs(2);
  low = probs(16 << 3);
  mid = probs(16 << 3);
  high = probs(256);
  decode(rc: RangeDecoder, posState: number): number {
    if (rc.bit(this.choice, 0) === 0) return rc.tree(this.low, posState << 3, 3);
    if (rc.bit(this.choice, 1) === 0) return 8 + rc.tree(this.mid, posState << 3, 3);
    return 16 + rc.tree(this.high, 0, 8);
  }
}

/** Decodes ZIP method-14 data to exactly `size` bytes; throws on corrupt data. */
export function decodeZipLzma(data: Uint8Array, size: number): Uint8Array {
  if (data.length < 9 || (data[2] | (data[3] << 8)) !== 5) throw new Error('corrupt LZMA header');
  let d = data[4];
  if (d >= 225) throw new Error('corrupt LZMA properties');
  const lc = d % 9;
  d = (d / 9) | 0;
  const lp = d % 5;
  const pb = (d / 5) | 0;
  let dictSize = (data[5] | (data[6] << 8) | (data[7] << 16) | (data[8] << 24)) >>> 0;
  if (dictSize < 4096) dictSize = 4096;
  const rc = new RangeDecoder(data.subarray(9));
  const out = new Uint8Array(size);
  let n = 0;
  const lit = probs(0x300 << (lc + lp));
  const isMatch = probs(12 << 4);
  const isRep0Long = probs(12 << 4);
  const isRep = probs(12);
  const isRepG0 = probs(12);
  const isRepG1 = probs(12);
  const isRepG2 = probs(12);
  const posSlot = probs(4 << 6);
  const posDecoders = probs(1 + 128 - 14);
  const align = probs(16);
  const lenDec = new LenDecoder();
  const repLenDec = new LenDecoder();
  let state = 0;
  let rep0 = 0, rep1 = 0, rep2 = 0, rep3 = 0;
  const pbMask = (1 << pb) - 1;
  const lpMask = (1 << lp) - 1;
  const fail = () => { throw new Error('corrupt LZMA data'); };

  while (n < size) {
    if (rc.bad) fail();
    const posState = n & pbMask;
    if (rc.bit(isMatch, (state << 4) + posState) === 0) {
      const prev = n > 0 ? out[n - 1] : 0;
      const base = 0x300 * (((n & lpMask) << lc) + (prev >> (8 - lc)));
      let sym = 1;
      if (state >= 7) {
        if (rep0 + 1 > n) fail();
        let matchByte = out[n - rep0 - 1];
        while (sym < 0x100) {
          const matchBit = (matchByte >> 7) & 1;
          matchByte <<= 1;
          const b = rc.bit(lit, base + ((1 + matchBit) << 8) + sym);
          sym = (sym << 1) | b;
          if (matchBit !== b) break;
        }
      }
      while (sym < 0x100) sym = (sym << 1) | rc.bit(lit, base + sym);
      out[n++] = sym - 0x100;
      state = state < 4 ? 0 : state < 10 ? state - 3 : state - 6;
      continue;
    }
    let len: number;
    if (rc.bit(isRep, state) !== 0) {
      if (n === 0) fail();
      if (rc.bit(isRepG0, state) === 0) {
        if (rc.bit(isRep0Long, (state << 4) + posState) === 0) {
          state = state < 7 ? 9 : 11;
          out[n] = out[n - rep0 - 1];
          n++;
          continue;
        }
      } else {
        let dist: number;
        if (rc.bit(isRepG1, state) === 0) dist = rep1;
        else {
          if (rc.bit(isRepG2, state) === 0) dist = rep2;
          else { dist = rep3; rep3 = rep2; }
          rep2 = rep1;
        }
        rep1 = rep0;
        rep0 = dist;
      }
      len = repLenDec.decode(rc, posState);
      state = state < 7 ? 8 : 11;
    } else {
      rep3 = rep2; rep2 = rep1; rep1 = rep0;
      len = lenDec.decode(rc, posState);
      state = state < 7 ? 7 : 10;
      const slot = rc.tree(posSlot, Math.min(len, 3) << 6, 6);
      if (slot < 4) rep0 = slot;
      else {
        const direct = (slot >>> 1) - 1;
        let dist = ((2 | (slot & 1)) << direct) >>> 0;
        if (slot < 14) dist += rc.reverse(posDecoders, dist - slot, direct);
        else dist = (dist + ((rc.direct(direct - 4) << 4) >>> 0) + rc.reverse(align, 0, 4)) >>> 0;
        rep0 = dist >>> 0;
      }
      if (rep0 === 0xffffffff) break; // end marker
      if (rep0 >= dictSize || rep0 >= n) fail();
    }
    len += 2;
    for (; len > 0 && n < size; len--) { out[n] = out[n - rep0 - 1]; n++; }
  }
  if (n !== size || rc.bad) fail();
  return out;
}
