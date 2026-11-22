// A small BZIP2 decoder for ZIP method 12: Huffman, move-to-front, inverse BWT, run-length. CRCs are not checked.

class Bits {
  pos = 0;
  b: Uint8Array;
  constructor(b: Uint8Array) {
    this.b = b;
  }
  read(n: number): number {
    let v = 0;
    for (let i = 0; i < n; i++) {
      const byte = this.b[this.pos >>> 3];
      if (byte === undefined) throw new Error('truncated BZIP2 data');
      v = (v << 1) | ((byte >> (7 - (this.pos & 7))) & 1);
      this.pos++;
    }
    return v >>> 0;
  }
  bit(): number {
    return this.read(1);
  }
}

const fail = (m: string): never => { throw new Error(`corrupt BZIP2 data: ${m}`); };

/** Decompresses a whole .bz2 stream (possibly several concatenated streams). */
export function bunzip2(data: Uint8Array): Uint8Array {
  const r = new Bits(data);
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (r.pos + 32 <= data.length * 8) {
    if (r.read(8) !== 0x42 || r.read(8) !== 0x5a || r.read(8) !== 0x68) fail('no BZh header');
    const level = r.read(8) - 0x30;
    if (level < 1 || level > 9) fail('bad block size');
    const max = level * 100000;
    for (;;) {
      const hi = r.read(24);
      const lo = r.read(24);
      r.read(32); // block or stream CRC
      if (hi === 0x177245 && lo === 0x385090) break; // end of stream
      if (hi !== 0x314159 || lo !== 0x265359) fail('bad block magic');
      const block = decodeBlock(r, max);
      chunks.push(block);
      total += block.length;
    }
    r.pos = (r.pos + 7) & ~7; // streams are byte-aligned
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

function decodeBlock(r: Bits, max: number): Uint8Array {
  if (r.bit()) fail('randomised blocks are not supported');
  const origPtr = r.read(24);
  // symbol map
  const used = r.read(16);
  const seqToUnseq: number[] = [];
  for (let i = 0; i < 16; i++) {
    if (used & (0x8000 >> i)) {
      const bits = r.read(16);
      for (let j = 0; j < 16; j++) if (bits & (0x8000 >> j)) seqToUnseq.push(i * 16 + j);
    }
  }
  if (!seqToUnseq.length) fail('no symbols');
  const alphaSize = seqToUnseq.length + 2;
  const nGroups = r.read(3);
  if (nGroups < 2 || nGroups > 6) fail('bad number of trees');
  const nSelectors = r.read(15);
  if (!nSelectors) fail('no selectors');
  const mtfGroups = Array.from({ length: nGroups }, (_, i) => i);
  const selectors = new Uint8Array(nSelectors);
  for (let i = 0; i < nSelectors; i++) {
    let j = 0;
    while (r.bit()) if (++j >= nGroups) fail('bad selector');
    const v = mtfGroups[j];
    mtfGroups.splice(j, 1);
    mtfGroups.unshift(v);
    selectors[i] = v;
  }
  // code lengths, then canonical Huffman tables
  const tables = [];
  for (let t = 0; t < nGroups; t++) {
    const lens = new Uint8Array(alphaSize);
    let len = r.read(5);
    for (let s = 0; s < alphaSize; s++) {
      for (;;) {
        if (len < 1 || len > 20) fail('bad code length');
        if (!r.bit()) break;
        len += r.bit() ? -1 : 1;
      }
      lens[s] = len;
    }
    let minLen = 32, maxLen = 0;
    for (const l of lens) { if (l < minLen) minLen = l; if (l > maxLen) maxLen = l; }
    // limit[l] = last code of length l, base[l] = offset into perm
    const perm: number[] = [];
    for (let l = minLen; l <= maxLen; l++) for (let s = 0; s < alphaSize; s++) if (lens[s] === l) perm.push(s);
    const limit = new Int32Array(maxLen + 2).fill(-1);
    const base = new Int32Array(maxLen + 2);
    let code = 0, idx = 0;
    for (let l = minLen; l <= maxLen; l++) {
      let count = 0;
      for (let s = 0; s < alphaSize; s++) if (lens[s] === l) count++;
      base[l] = idx - code;
      code += count;
      idx += count;
      limit[l] = code - 1;
      code <<= 1;
    }
    tables.push({ minLen, maxLen, perm, limit, base });
  }
  // Huffman + MTF + RUNA/RUNB
  const tt = new Uint32Array(max);
  const counts = new Int32Array(256);
  const mtf = Array.from({ length: seqToUnseq.length }, (_, i) => i);
  const EOB = alphaSize - 1;
  let n = 0;
  let group = 0;
  let left = 0;
  let table = tables[0];
  let run = 0, runWeight = 1;
  const flushRun = () => {
    if (!run) return;
    const b = seqToUnseq[mtf[0]];
    if (n + run > max) fail('block too long');
    counts[b] += run;
    while (run--) tt[n++] = b;
    run = 0;
    runWeight = 1;
  };
  for (;;) {
    if (!left) {
      if (group >= nSelectors) fail('selectors run out');
      table = tables[selectors[group++]];
      left = 50;
    }
    left--;
    let l = table.minLen;
    let v = r.read(l);
    while (l <= table.maxLen && v > table.limit[l]) { v = (v << 1) | r.bit(); l++; }
    if (l > table.maxLen) fail('bad Huffman code');
    const sym = table.perm[v + table.base[l]];
    if (sym <= 1) { // RUNA, RUNB
      run += (sym + 1) * runWeight;
      runWeight <<= 1;
      if (run > max) fail('run too long');
      continue;
    }
    flushRun();
    if (sym === EOB) break;
    const k = sym - 1;
    const v2 = mtf[k];
    mtf.splice(k, 1);
    mtf.unshift(v2);
    const b = seqToUnseq[v2];
    if (n >= max) fail('block too long');
    counts[b]++;
    tt[n++] = b;
  }
  if (origPtr >= n) fail('bad origin pointer');
  // inverse BWT
  const start = new Int32Array(256);
  for (let i = 0, s = 0; i < 256; i++) { start[i] = s; s += counts[i]; }
  for (let i = 0; i < n; i++) {
    const b = tt[i] & 0xff;
    tt[start[b]++] |= i << 8;
  }
  // walk, undoing the initial run-length encoding (4 equal bytes + a count)
  const out: number[] = [];
  let pos = tt[origPtr] >>> 8;
  let last = -1, same = 0;
  for (let i = 0; i < n; i++) {
    const t = tt[pos];
    const b = t & 0xff;
    pos = t >>> 8;
    if (same === 4) {
      for (let k = 0; k < b; k++) out.push(last);
      same = 0;
      last = -1;
      continue;
    }
    out.push(b);
    if (b === last) same++;
    else { last = b; same = 1; }
  }
  return Uint8Array.from(out);
}
