"""Reads Text Tables 1 without dependencies. python3 read_txtab.py FILE prints a summary.

read_txtab(path) -> {"first": {...}, "meta": {...}, "notes": [...], "tables": [...]}. A table has "name", "keys", "columns",
"meta", "lines" (its other system lines), "header" (cells), "records" (texts, None is null), or "records": None and "problem".
Reads .txtab, .txtab.zip and reference= files. Not a validator, and no column files (storage=columns).
"""
import csv
import io
import pathlib
import posixpath
import re
import sys
import zipfile

DELIMS = {"comma": ",", "tab": "\t", "pipe": "|", "semicolon": ";"}
QUOTES = {"double": '"', "single": "'", "none": None}
LISTS = {"null", "true", "false", "sql-type", "key"}
TOKEN = re.compile(r' *([^\s="]+)=("(?:[^"]|"")*"(?= |$)|[^" ][^ ]*|(?= |$))')
# an empty field is null in these; in string, binary and columns without a known type it is an empty text
TYPED = re.compile(r"(byte|short|int|long|decimal|float|double|boolean|date|time|datetime|datetimetz|uuid|json)(\([\d,]+\))?(\[\])?$|(string|binary)(\(\d+\))?\[\]$")
ESCAPES = {"\\n": "\n", "\\r": "\r", "\\t": "\t", "\\\\": "\\"}


def tokens(s):
    """key=value tokens -> dict; keys that may repeat have lists"""
    out, at = {}, 0
    s = s.strip(" ")
    while at < len(s):
        m = TOKEN.match(s, at)
        if not m:
            raise ValueError(f"not key=value: {s[at:]!r}")
        k, v, at = m[1], m[2], m.end()
        v = v[1:-1].replace('""', '"') if v.startswith('"') else v
        if k in LISTS:
            out.setdefault(k, []).append(v)
        else:
            out[k] = v
    return out


def note(s):
    """an address, then text"""
    n, at = {}, 0
    while (m := TOKEN.match(s, at)) and (m[1] in ("col", "row", "key", "author", "created") or m[1].startswith("x-")):
        n |= {k: n.get(k, []) + v if k == "key" else v for k, v in tokens(m[0]).items()}
        at = m.end()
    text = s[at:].strip()
    return {**n, "text": text[2:].strip() if text.startswith("-- ") else text}


def fields(line, delim, quote):
    if quote is None:
        return line.split(delim)
    return next(csv.reader([line], delimiter=delim, quotechar=quote, strict=True), []) or [""]


def value(v, column, markers):
    """a field -> its text, or None"""
    kind = column.get("type", "string")
    if kind == "boolean" and v in column.get("true", ["true", "1"]) + column.get("false", ["false", "0"]):
        return v
    if v in markers or v in column.get("null", []):
        return None
    if v == "" and TYPED.match(kind):
        return None
    return re.sub(r"\\[nrt\\]", lambda m: ESCAPES[m[0]], v) if column.get("escape") == "backslash" else v


def read_txtab(path):
    path = pathlib.Path(path)
    if zipfile.is_zipfile(path):
        z = zipfile.ZipFile(path)
        return parse(z.read(z.infolist()[0]), z.read)
    return parse(path.read_bytes(), lambda name: (path.parent / name).read_bytes())


def parse(data, open_reference):
    lines = data.decode("utf-8-sig").split("\n")
    if lines[-1] == "":
        lines.pop()
    lines = [x.removesuffix("\r") for x in lines]
    if not lines or not lines[0].startswith("# texttables="):
        raise ValueError("not a Text Tables file: line 1 does not start with '# texttables='")
    first = tokens(lines[0][2:])
    new = lambda keys: {"name": keys.get("name"), "keys": keys, "columns": [], "meta": {}, "lines": [], "raw": []}
    explicit = any(x.startswith("# table ") or x == "# table" for x in lines)
    doc = {"first": first, "meta": {}, "notes": [], "tables": []}
    t = None if explicit else new({})
    if t:
        doc["tables"].append(t)
        t["meta"] = doc["meta"]
    for x in lines[1:]:
        if x != "#" and not x.startswith("# "):
            if t is None and x:
                raise ValueError(f"a record before the first '# table' line: {x!r}")
            if t and (x or t["raw"]):          # empty lines before the first record are skipped
                t["raw"].append(x)
            continue
        word, _, payload = x[2:].partition(" ")
        if word == "table":
            t = new(tokens(payload))
            doc["tables"].append(t)
        elif word == "column" and t:
            t["columns"].append(tokens(payload))
        elif word.startswith("meta-"):
            (t or doc)["meta"][word[5:]] = payload.strip()
        elif word == "note":
            n = note(payload)
            if t and t["raw"] and "row" not in n and "key" not in n:
                above = len(t["raw"]) - (t["keys"].get("header", "1") == "1")
                if above:
                    n["row"] = str(above - 1)
            doc["notes"].append({"table": doc["tables"].index(t) if explicit and t else None, **n})
        elif word not in ("", "--", "page", "header"):
            (t or doc).setdefault("lines", []).append(x)
    for t in doc["tables"]:
        load(t, first, open_reference)
    if not explicit and not t["header"] and not t["records"]:
        doc["tables"] = []
    return doc


def load(t, first, open_reference):
    keys, raw = t["keys"], t.pop("raw")
    ref = keys.get("reference")
    get = lambda k, default: keys.get(k, first.get(k, default))
    delim = get("delim", "comma" if ref else "semicolon")
    quote = get("quote", "double")
    delim, quote = DELIMS.get(delim, delim), QUOTES.get(quote, quote)
    t["header"], t["records"] = [], None
    if ref and ref.endswith("/"):
        t["problem"] = "stored by column: see references/archives.md"
        return
    if ref:
        ref = posixpath.normpath(ref)
        if re.match(r"/|[A-Za-z][A-Za-z0-9+.-]*:|\.\.(/|$)", ref) or "\\" in ref:
            t["problem"] = f"the path leaves the directory: {ref}"
            return
        try:
            data = open_reference(ref)
            bom = next((e for b, e in ((b"\xef\xbb\xbf", "utf-8-sig"), (b"\xff\xfe", "utf-16"), (b"\xfe\xff", "utf-16")) if data.startswith(b)), None)
            text = data.decode(bom or keys.get("encoding", "utf-8"))
        except (OSError, LookupError, RuntimeError, UnicodeError) as e:  # RuntimeError: a password
            t["problem"] = f"cannot read {ref}: {e}"
            return
        how = dict(quotechar=quote) if quote else dict(quoting=csv.QUOTE_NONE, quotechar=None)
        rows = [r or [""] for r in csv.reader(io.StringIO(text, newline=""), delimiter=delim, strict=True, **how)]
    else:
        rows = [fields(x, delim, quote) for x in raw]
    if keys.get("header", "1") == "1" and rows:
        t["header"] = rows.pop(0)
        if len(t["header"]) == 1 and "delim" not in {**first, **keys} and re.search(r"[,\t|]", t["header"][0]):
            t["problem"] = f"delim= is missing: the header is one field, {t['header'][0]!r}"
    width = len(t["header"] or (rows[0] if rows else []))
    for i, r in enumerate(rows):
        if len(r) != width:
            raise ValueError(f"table {t['name']}: record {i} has {len(r)} fields instead of {width}")
    bound = [{}] * width
    for c in reversed(t["columns"]):                   # the first of several wins
        cell = c.get("title", c.get("name"))
        at = t["header"].index(cell) if cell in t["header"] else int(c["index"]) if keys.get("header") == "0" and "index" in c else width
        if at < width:
            bound[at] = c
    markers = get("null", [])
    t["records"] = [[value(v, c, markers) for v, c in zip(r, bound)] for r in rows]


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    doc = read_txtab(sys.argv[1])
    print("first line:", doc["first"], " file:", doc["meta"])
    if "tables" in doc["first"] and int(doc["first"]["tables"]) != len(doc["tables"]):
        print(f"!! tables={doc['first']['tables']}, but the file has {len(doc['tables'])}")
    for i, t in enumerate(doc["tables"]):
        print(f"\n[{i}] {t['name'] or '(no name)'}", {k: v for k, v in t["keys"].items() if k != "name"})
        if t.get("problem"):
            print("   !!", t["problem"])
        for c in t["columns"]:
            print("    column", c)
        if t["meta"] and t["meta"] is not doc["meta"]:
            print("    meta", t["meta"])
        for x in t["lines"]:
            print("   ", x)
        if t["records"] is not None:
            n = len(t["records"])
            print(f"    {n} records", "" if t["keys"].get("rows", str(n)) == str(n) else f"!! rows={t['keys']['rows']}")
            for r in [t["header"], *t["records"][:3]]:
                print("     ", r)
    for x in doc.get("lines", []):
        print(x)
    for n in doc["notes"]:
        print("note", n)
