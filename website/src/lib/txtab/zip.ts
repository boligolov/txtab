// Minimal ZIP reader: central directory (with ZIP64), local headers; Store, Deflate, BZIP2 and LZMA.
import { inflateSync } from 'fflate';
import { bunzip2 } from './bzip2.ts';
import { decodeZipLzma } from './lzma.ts';

export interface ZipEntry {
  name: string;
  method: number;
  flags: number;
  compressedSize: number;
  size: number;
  localOffset: number;
  isDir: boolean;
}

export interface ZipFile {
  entries: ZipEntry[];
  /** Raw end-of-central-directory comment bytes. */
  comment: Uint8Array;
  read(entry: ZipEntry): Uint8Array;
}

export const METHOD_NAMES: Record<number, string> = {
  0: 'Store', 8: 'Deflate', 9: 'Deflate64', 12: 'BZIP2', 14: 'LZMA', 93: 'Zstandard',
};
/** Methods the spec allows (archive.md#compression-and-encryption). */
export const ALLOWED_METHODS = new Set([0, 8, 9, 12, 14, 93]);
/** Methods this implementation decodes. */
export const DECODED_METHODS = new Set([0, 8, 12, 14]);

export class ZipError extends Error {}

/** Spec-allowed method this implementation cannot decode yet: a capability gap, not a file defect. */
export class ZipGap extends Error {}

export function openZip(bytes: Uint8Array): ZipFile {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (o: number) => v.getUint16(o, true);
  const u32 = (o: number) => v.getUint32(o, true);
  const u64 = (o: number) => Number(v.getBigUint64(o, true));

  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (u32(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new ZipError('not a ZIP archive: no end of central directory');
  const commentLen = u16(eocd + 20);
  const comment = bytes.subarray(eocd + 22, eocd + 22 + commentLen);
  let count = u16(eocd + 10);
  let cdOffset = u32(eocd + 16);
  // ZIP64 end of central directory locator sits right before the EOCD
  if (eocd >= 20 && u32(eocd - 20) === 0x07064b50) {
    const z64 = u64(eocd - 20 + 8);
    if (u32(z64) === 0x06064b50) {
      count = u64(z64 + 32);
      cdOffset = u64(z64 + 48);
    }
  }
  const entries: ZipEntry[] = [];
  let p = cdOffset;
  for (let k = 0; k < count; k++) {
    if (u32(p) !== 0x02014b50) throw new ZipError('broken central directory');
    const flags = u16(p + 8);
    const method = u16(p + 10);
    let csize = u32(p + 20);
    let usize = u32(p + 24);
    const nameLen = u16(p + 28);
    const extraLen = u16(p + 30);
    const cmtLen = u16(p + 32);
    let local = u32(p + 42);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    // ZIP64 extra field: the 0xFFFFFFFF values, in order
    let e = p + 46 + nameLen;
    const end = e + extraLen;
    while (e + 4 <= end) {
      const id = u16(e);
      const len = u16(e + 2);
      if (id === 0x0001) {
        let q = e + 4;
        if (usize === 0xffffffff) { usize = u64(q); q += 8; }
        if (csize === 0xffffffff) { csize = u64(q); q += 8; }
        if (local === 0xffffffff) { local = u64(q); q += 8; }
      }
      e += 4 + len;
    }
    entries.push({ name, method, flags, compressedSize: csize, size: usize, localOffset: local, isDir: name.endsWith('/') });
    p += 46 + nameLen + extraLen + cmtLen;
  }

  const read = (entry: ZipEntry): Uint8Array => {
    const o = entry.localOffset;
    if (u32(o) !== 0x04034b50) throw new ZipError(`broken local header for ${entry.name}`);
    const start = o + 30 + u16(o + 26) + u16(o + 28);
    const raw = bytes.subarray(start, start + entry.compressedSize);
    if (entry.flags & 1) throw new ZipError(`${entry.name} is encrypted`);
    if (entry.method === 0) return raw;
    if (entry.method === 8) return inflateSync(raw);
    if (entry.method === 12) return bunzip2(raw);
    if (entry.method === 14) return decodeZipLzma(raw, entry.size);
    if (ALLOWED_METHODS.has(entry.method)) throw new ZipGap(`${METHOD_NAMES[entry.method]} is not implemented in this parser`);
    throw new ZipError(`unsupported compression method ${entry.method}`);
  };
  return { entries, comment, read };
}
