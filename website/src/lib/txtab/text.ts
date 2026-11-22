// Tokenizer for key=value payloads, CSV record splitting, encodings.

// ---------------------------------------------------------------- key=value

export interface KvResult {
  pairs: [string, string][];
  error?: string;
}

/** first-line.md#tokens: space-separated key=value, split on the first '=', "…" with "" for a quote. */
export function tokenizeKv(s: string): KvResult {
  const pairs: [string, string][] = [];
  const n = s.length;
  let i = 0;
  while (i < n) {
    while (i < n && s[i] === ' ') i++;
    if (i >= n) break;
    let j = i;
    while (j < n && s[j] !== '=' && s[j] !== ' ') j++;
    if (j >= n || s[j] !== '=') return { pairs, error: `token "${s.slice(i, j)}" has no "="` };
    const key = s.slice(i, j);
    if (!key) return { pairs, error: 'empty key' };
    j++;
    let value = '';
    if (s[j] === '"') {
      j++;
      let out = '';
      for (;;) {
        if (j >= n) return { pairs, error: `unterminated quote in ${key}=` };
        if (s[j] === '"') {
          if (s[j + 1] === '"') {
            out += '"';
            j += 2;
            continue;
          }
          j++;
          break;
        }
        out += s[j++];
      }
      if (j < n && s[j] !== ' ') return { pairs, error: `text after the closing quote of ${key}=` };
      value = out;
    } else {
      let k = j;
      while (k < n && s[k] !== ' ') k++;
      value = s.slice(j, k);
      j = k;
    }
    pairs.push([key, value]);
    i = j;
  }
  return { pairs };
}

// ---------------------------------------------------------------- dialect

const DELIMS: Record<string, string> = { comma: ',', tab: '\t', pipe: '|', semicolon: ';' };
const QUOTES: Record<string, string | null> = { none: null, double: '"', single: "'" };

export const delimChars = (v: string) => DELIMS[v] ?? v;
export const quoteChar = (v: string): string | null => (v in QUOTES ? QUOTES[v] : v);

export type Split = { fields: string[]; quoted: boolean[] } | { unterminated: true };

/** One record, single line. A quote left open at the end of the line means the value had a raw line break. */
export function splitRecord(line: string, delim: string, quote: string | null): Split {
  if (quote === null) {
    const fields = line.split(delim);
    return { fields, quoted: fields.map(() => false) };
  }
  const fields: string[] = [];
  const quoted: boolean[] = [];
  const n = line.length;
  let i = 0;
  for (;;) {
    if (line.startsWith(quote, i)) {
      i += quote.length;
      let out = '';
      for (;;) {
        if (i >= n) return { unterminated: true };
        if (line.startsWith(quote, i)) {
          if (line.startsWith(quote, i + quote.length)) {
            out += quote;
            i += quote.length * 2;
            continue;
          }
          i += quote.length;
          break;
        }
        out += line[i++];
      }
      // anything up to the next delimiter after a closing quote is kept literally
      const next = line.indexOf(delim, i);
      out += next < 0 ? line.slice(i) : line.slice(i, next);
      fields.push(out);
      quoted.push(true);
      if (next < 0) break;
      i = next + delim.length;
    } else {
      const next = line.indexOf(delim, i);
      fields.push(next < 0 ? line.slice(i) : line.slice(i, next));
      quoted.push(false);
      if (next < 0) break;
      i = next + delim.length;
    }
  }
  return { fields, quoted };
}

// ---------------------------------------------------------------- encodings

export interface Bom {
  encoding: string;
  length: number;
}

/** file-structure.md#encoding; UTF-32LE is checked before UTF-16LE. */
export function sniffBom(b: Uint8Array): Bom | null {
  if (b.length >= 4 && b[0] === 0 && b[1] === 0 && b[2] === 0xfe && b[3] === 0xff) return { encoding: 'UTF-32BE', length: 4 };
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xfe && b[2] === 0 && b[3] === 0) return { encoding: 'UTF-32LE', length: 4 };
  if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) return { encoding: 'UTF-16BE', length: 2 };
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return { encoding: 'UTF-16LE', length: 2 };
  if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return { encoding: 'UTF-8', length: 3 };
  return null;
}

/** Comparable form of an encoding name: lower case, no '-' or '_'. */
export const encodingKey = (name: string) => name.toLowerCase().replace(/[-_]/g, '');

const WIDE = new Set(['utf16', 'utf16le', 'utf16be', 'utf32', 'utf32le', 'utf32be', 'ucs2', 'ucs4']);
export const isAsciiCompatible = (name: string) => !WIDE.has(encodingKey(name));

export const sameEncoding = (a: string, b: string) => {
  const ka = encodingKey(a);
  const kb = encodingKey(b);
  return ka === kb || (ka === 'utf8' && kb === 'utf8');
};

export type Decode = (bytes: Uint8Array) => string;

function decodeUtf32(bytes: Uint8Array, little: boolean): string {
  if (bytes.length % 4) throw new Error('truncated UTF-32');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let out = '';
  for (let i = 0; i < bytes.length; i += 4) {
    const cp = view.getUint32(i, little);
    if (cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) throw new Error('invalid UTF-32 code point');
    out += String.fromCodePoint(cp);
  }
  return out;
}

/** A strict decoder for an encoding name, or null when the name is unknown. Throws on bytes that do not decode. */
export function decoderFor(name: string): Decode | null {
  const key = encodingKey(name);
  if (key === 'utf32le' || key === 'utf32') return (b) => decodeUtf32(b, true);
  if (key === 'utf32be') return (b) => decodeUtf32(b, false);
  let label = name;
  if (key === 'utf16') label = 'utf-16le';
  try {
    const td = new TextDecoder(label, { fatal: true, ignoreBOM: true });
    return (b) => td.decode(b);
  } catch {
    return null;
  }
}

export const latin1 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return s;
};
