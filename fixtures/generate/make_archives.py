#!/usr/bin/env python3
"""Deterministic generator for fixtures/archive/**/*.txtab.zip.

Run from fixtures/:  python3 generate/make_archives.py
Sources live in archive-src/<valid|invalid>/<NNN_slug>/; every file there becomes an entry.
Byte-level defects (unsupported method, encryption flag) are applied after writing.
Same input, same bytes: fixed timestamps, fixed attributes, entries in the order given.
"""
import io
import os
import re
import struct
import zipfile
import pathlib

ROOT = pathlib.Path('.')
SRC = ROOT / 'archive-src'
OUT = ROOT / 'archive'
DATE = (1980, 1, 1, 0, 0, 0)
LIMIT = 65535

META_FIRST = {'meta-source', 'meta-author', 'meta-created', 'meta-exported', 'meta-as-of', 'meta-license', 'meta-tool'}


# ------------------------------------------------------------------ comment

def system_lines(text):
    """Main-file lines without data records, as (line, keyword) — keyword None for first line / comments."""
    lines = text.split('\n')
    if lines and lines[-1] == '':
        lines = lines[:-1]
    first = lines[0].lstrip('﻿')
    prefix = first.split(' ', 1)[0]
    m = re.search(r'\bheader=(\d)', first)
    file_header = int(m.group(1)) if m else 1
    out = [(first, 'texttables')]
    i, n = 1, len(lines)
    in_table, header, rows, ref = False, file_header, 0, False
    while i < n:
        ln = lines[i]
        is_sys = ln == prefix or ln.startswith(prefix + ' ')
        if is_sys:
            tok = ln[len(prefix) + 1:].split(' ', 1)[0] if ln != prefix else '--'
            if tok == 'table':
                in_table = True
                mh = re.search(r'\bheader=(\d)', ln)
                header = int(mh.group(1)) if mh else file_header
                mr = re.search(r'\brows=(\d+)', ln)
                rows = int(mr.group(1)) if mr else 0
                ref = 'reference=' in ln
            out.append((ln, tok))
            i += 1
            continue
        # data section of the current table: skip header row + rows records
        skip = (header + rows) if in_table and not ref else 1
        i += skip
        in_table = False
    return out


def level(tok):
    if tok in ('texttables', 'table'):
        return 0
    if tok in META_FIRST:
        return 1
    if tok == 'column':
        return 2
    if tok.startswith('agg-'):
        return 3
    if tok == 'sql-pre-data':
        return 4
    if tok == 'sql-post-data':
        return 5
    if tok.startswith('meta-'):
        return 6
    if tok == 'sql-dql':
        return 7
    if tok == 'chart' or tok.startswith('chart-'):
        return 8
    if tok in ('note', 'link'):
        return 9
    return 10


def make_comment(text, limit=LIMIT):
    sl = [(ln, tok) for ln, tok in system_lines(text) if tok != '--']
    prefix = sl[0][0].split(' ', 1)[0]
    flag = prefix + ' meta-comment-truncated'

    def render(maxlevel, truncated):
        kept = [ln for ln, tok in sl if level(tok) <= maxlevel]
        if truncated:
            kept.insert(1, flag)
        return ('\n'.join(kept) + '\n').encode('utf-8')

    full = render(10, False)
    if len(full) <= limit:
        return full
    best = render(0, True)
    for lv in range(1, 11):
        cand = render(lv, True)
        if len(cand) > limit:
            break
        best = cand
    return best


# ------------------------------------------------------------------ zip writing

def write_zip(path, entries, comment=b'', method=zipfile.ZIP_DEFLATED, zip64=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as z:
        for name, data in entries:
            info = zipfile.ZipInfo(name, DATE)
            info.compress_type = method
            info.external_attr = 0o644 << 16
            info.create_system = 3
            with z.open(info, 'w', force_zip64=zip64) as f:
                f.write(data)
        z.comment = comment
    path.write_bytes(buf.getvalue())


def patch_first_entry(path, method=None, flags_or=0):
    """Patch compression method / general-purpose flags of the first local and central header."""
    b = bytearray(path.read_bytes())
    lh = b.find(b'PK\x03\x04')
    ch = b.find(b'PK\x01\x02')
    if method is not None:
        struct.pack_into('<H', b, lh + 8, method)
        struct.pack_into('<H', b, ch + 10, method)
    if flags_or:
        for off in (lh + 6, ch + 8):
            v = struct.unpack_from('<H', b, off)[0]
            struct.pack_into('<H', b, off, v | flags_or)
    path.write_bytes(bytes(b))


def entries_from(src, order=None):
    files = [p for p in sorted(src.rglob('*')) if p.is_file() and not p.relative_to(src).as_posix().startswith('_beside/')]
    rel = {p.relative_to(src).as_posix(): p.read_bytes() for p in files}
    names = order or sorted(rel, key=lambda n: (not n.endswith('.txtab'), n))
    return [(n, rel[n]) for n in names]


# ------------------------------------------------------------------ fixtures

def big_main():
    cols = ['# column name=c%04d type=decimal unit=EUR description="%s"' % (i, 'x' * 60) for i in range(500)]
    notes = ['# note col=c%04d text="%s"' % (i, 'n' * 80) for i in range(300)]
    t = ['# texttables=0.1 tables=2', '# meta-source generator', '# meta-comment wide export',
         '# table name=wide rows=1'] + cols + ['# agg-count-nonnull ' + ','.join('1' for _ in range(500))] + notes
    t += [','.join('c%04d' % i for i in range(500)), ','.join('1' for _ in range(500))]
    t += ['# table name=small rows=1', '# column name=id type=int', '# note col=id text="kept only if it fits"', 'id', '1']
    return '\n'.join(t) + '\n'


def ensure_src(rel, files):
    d = SRC / rel
    for name, data in files.items():
        p = d / name
        p.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(data, str):
            data = data.encode('utf-8')
        if not p.exists() or p.read_bytes() != data:
            p.write_bytes(data)
    return d


def build():
    # Sources that are generated themselves (too large or repetitive to hand-write).
    ensure_src('valid/008_comment_truncated', {'008_comment_truncated.txtab': big_main()})

    specs = []  # (group, name, kwargs)
    for d in sorted((SRC / 'valid').iterdir()) + sorted((SRC / 'invalid').iterdir()):
        specs.append((d.parent.name, d.name))

    special = {
        'valid/009_comment_complete_no_comments': {},
        'valid/010_store': {'method': zipfile.ZIP_STORED},
        'valid/011_bzip2': {'method': zipfile.ZIP_BZIP2},
        'valid/012_zip64': {'zip64': True},
        'valid/013_lzma': {'method': zipfile.ZIP_LZMA},
        'valid/014_comment_not_utf8': {'comment': b'# texttables=0.1\n# table rows=1 \xff\xfe\n'},
        'valid/015_comment_not_prefix': {'comment': b'exported by somebody\n'},
        'valid/016_comment_disagree': {'comment_edit': ('rows=1', 'rows=99')},
        'valid/019_no_comment': {'comment': b''},
        'invalid/001_zip_main_not_first': {'order': ['customers.csv', '001_zip_main_not_first.txtab']},
        'invalid/003_zip_unsupported_compression': {'patch_method': 99},
        'invalid/004_zip_encrypted': {'patch_flags': 0x1},
    }

    for group, name in specs:
        key = f'{group}/{name}'
        opt = special.get(key, {})
        src = SRC / group / name
        entries = entries_from(src, opt.get('order'))
        main = next((d for n, d in entries if n.endswith('.txtab') and '/' not in n), None)
        if 'comment' in opt:
            comment = opt['comment']
        elif main is not None and group == 'valid':
            comment = make_comment(main.decode('utf-8'))
            if 'comment_edit' in opt:
                a, b = opt['comment_edit']
                comment = comment.replace(a.encode(), b.encode(), 1)
        else:
            comment = b''
        out = OUT / group / (name + '.txtab.zip')
        write_zip(out, entries, comment, opt.get('method', zipfile.ZIP_DEFLATED), opt.get('zip64', False))
        if 'patch_method' in opt:
            patch_first_entry(out, method=opt['patch_method'])
        if 'patch_flags' in opt:
            patch_first_entry(out, flags_or=opt['patch_flags'])
        beside = src / '_beside'
        if beside.is_dir():  # files that sit next to the archive on disk, not inside it
            for p in sorted(beside.iterdir()):
                (OUT / group / p.name).write_bytes(p.read_bytes())
        print(out, len(comment), 'comment bytes')


if __name__ == '__main__':
    os.chdir(pathlib.Path(__file__).resolve().parent.parent)
    build()
