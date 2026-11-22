// The portable formula language of columns.md#formula-language: parse only, to validate and find references.

const FUNCTIONS = new Set([
  'abs', 'round', 'floor', 'ceil', 'coalesce', 'nullif', 'least', 'greatest',
  'length', 'lower', 'upper', 'trim', 'substr', 'concat',
]);
const WORDS = new Set(['and', 'or', 'not', 'case', 'when', 'then', 'else', 'end', 'true', 'false', 'null']);

type Tok = { k: 'num' | 'str' | 'id' | 'op' | 'word' | 'end'; v: string };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i));
      if (!m) throw new Error(`bad number at ${i}`);
      out.push({ k: 'num', v: m[0] });
      i += m[0].length;
      continue;
    }
    if (c === "'") {
      let j = i + 1;
      let s = '';
      for (;;) {
        if (j >= src.length) throw new Error('unterminated string');
        if (src[j] === "'") {
          if (src[j + 1] === "'") { s += "'"; j += 2; continue; }
          break;
        }
        s += src[j++];
      }
      out.push({ k: 'str', v: s });
      i = j + 1;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      const low = m[0].toLowerCase();
      out.push(WORDS.has(low) ? { k: 'word', v: low } : { k: 'id', v: m[0] });
      i += m[0].length;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '<>' || two === '<=' || two === '>=') { out.push({ k: 'op', v: two }); i += 2; continue; }
    if ('+-*/%=<>(),'.includes(c)) { out.push({ k: 'op', v: c }); i++; continue; }
    throw new Error(`unexpected "${c}"`);
  }
  out.push({ k: 'end', v: '' });
  return out;
}

export interface FormulaInfo {
  /** Column names the formula reads, in order of first use. */
  refs: string[];
}

/** Parses a formula; throws an Error with a message when it does not parse. */
export function parseFormula(src: string): FormulaInfo {
  const t = lex(src);
  let p = 0;
  const refs: string[] = [];
  const peek = () => t[p];
  const isOp = (v: string) => t[p].k === 'op' && t[p].v === v;
  const isWord = (v: string) => t[p].k === 'word' && t[p].v === v;
  const expectOp = (v: string) => {
    if (!isOp(v)) throw new Error(`expected "${v}"`);
    p++;
  };
  const expectWord = (v: string) => {
    if (!isWord(v)) throw new Error(`expected ${v}`);
    p++;
  };

  function expr(): void { or(); }
  function or(): void { and(); while (isWord('or')) { p++; and(); } }
  function and(): void { not(); while (isWord('and')) { p++; not(); } }
  function not(): void { if (isWord('not')) { p++; not(); } else cmp(); }
  function cmp(): void {
    add();
    if (t[p].k === 'op' && ['=', '<>', '<', '<=', '>', '>='].includes(t[p].v)) { p++; add(); }
  }
  function add(): void { mul(); while (isOp('+') || isOp('-')) { p++; mul(); } }
  function mul(): void { unary(); while (isOp('*') || isOp('/') || isOp('%')) { p++; unary(); } }
  function unary(): void { if (isOp('-')) { p++; unary(); } else primary(); }
  function primary(): void {
    const tok = peek();
    if (tok.k === 'num' || tok.k === 'str') { p++; return; }
    if (tok.k === 'word' && (tok.v === 'true' || tok.v === 'false' || tok.v === 'null')) { p++; return; }
    if (tok.k === 'word' && tok.v === 'case') {
      p++;
      if (!isWord('when')) throw new Error('case without when');
      while (isWord('when')) { p++; expr(); expectWord('then'); expr(); }
      if (isWord('else')) { p++; expr(); }
      expectWord('end');
      return;
    }
    if (tok.k === 'id') {
      p++;
      if (isOp('(')) {
        if (!FUNCTIONS.has(tok.v.toLowerCase())) throw new Error(`unknown function ${tok.v}`);
        p++;
        if (!isOp(')')) {
          expr();
          while (isOp(',')) { p++; expr(); }
        }
        expectOp(')');
        return;
      }
      if (!refs.includes(tok.v)) refs.push(tok.v);
      return;
    }
    if (isOp('(')) { p++; expr(); expectOp(')'); return; }
    throw new Error(tok.k === 'end' ? 'unexpected end' : `unexpected "${tok.v}"`);
  }

  expr();
  if (t[p].k !== 'end') throw new Error(`unexpected "${t[p].v}"`);
  return { refs };
}
