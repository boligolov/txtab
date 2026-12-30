#!/usr/bin/env python3
"""Checks the core suite (fixtures/core) and the vocabulary spec/core.json against spec/core.md.

Run from fixtures/:  python3 generate/check_core.py
- every file under core/{valid,invalid,not-txtab} has exactly one manifest entry, or is a companion of one
  (NNN_<slug>.*, see fixtures/README.md), and every entry a file; superseded_by names an entry;
- error_kinds equals the code table of spec/core.md (Conformance), and every code has a fixture;
- every `exercises` anchor is a heading of spec/core.md, and every normative heading has a fixture;
- fixtures.json mirrors fixtures.yaml;
- spec/core.json has the codes (with severity), keywords, keys, defaults, types and names of spec/core.md, and every
  code it lists is used by one of its rules;
- spec/core.json is valid against spec/core.schema.json.
Needs pyyaml and jsonschema.
Exits 1 on any problem.
"""
import json
import os
import pathlib
import re
import sys

import jsonschema
import yaml

os.chdir(pathlib.Path(__file__).resolve().parent.parent)
SUITE = pathlib.Path("core")
SPEC = pathlib.Path("../spec/core.md")
INFORMATIVE = {"core", "principles", "compatibility-informative", "vocabulary"}  # headings that need no fixture

problems = []
head, entries = yaml.safe_load_all((SUITE / "fixtures.yaml").read_text(encoding="utf-8"))

# files <-> entries
ids = [e["id"] for e in entries]
for i in sorted({i for i in ids if ids.count(i) > 1}):
    problems.append(f"duplicate entry: {i}")
files = {p.relative_to(SUITE).as_posix() for d in ("valid", "invalid", "not-txtab") for p in (SUITE / d).iterdir()}
stems = {i.rsplit(".", 1)[0] + "." for i in ids}  # valid/079_reference.  ->  valid/079_reference.orders.csv
for f in sorted(files - set(ids)):
    if not any(f.startswith(s) for s in stems):
        problems.append(f"file without entry: {f}")
for i in sorted(set(ids) - files):
    problems.append(f"entry without file: {i}")
for e in entries:
    if e.get("superseded_by") and e["superseded_by"] not in ids:
        problems.append(f"{e['id']}: superseded_by names no entry: {e['superseded_by']}")

# codes <-> spec/core.md
spec = SPEC.read_text(encoding="utf-8")
conformance = spec[spec.index("## Conformance"):]
codes = []
for line in conformance.splitlines():
    if line.startswith("| `"):
        codes += re.findall(r"`([a-z0-9-]+)`", line.split("|")[1])
if sorted(head["error_kinds"]) != sorted(codes):
    problems.append(f"error_kinds differ from spec/core.md: missing {sorted(set(codes) - set(head['error_kinds']))}, "
                    f"extra {sorted(set(head['error_kinds']) - set(codes))}")
used = set()
for e in entries:
    x = e["expect"]
    if x.get("error_kind"):
        used.add(x["error_kind"])
    used.update(x.get("warnings", []))
    used.update(x.get("verify_errors", []))
    for c in [x.get("error_kind"), *x.get("warnings", []), *x.get("verify_errors", [])]:
        if c and c not in codes:
            problems.append(f"{e['id']}: unknown code {c}")
for c in codes:
    if c not in used:
        problems.append(f"code without fixture: {c}")


# anchors <-> headings (GitHub-style ids, as the website builds them)
def slugify(text):
    return re.sub(r"[^\w\- ]", "", text.lower().strip()).replace(" ", "-")


prose = re.sub(r"^```.*?^```", "", spec, flags=re.M | re.S)  # headings, not `#` lines inside code blocks
headings = {slugify(m.group(1)) for m in re.finditer(r"^#{1,6} (.+)$", prose, re.M)}
exercised = set()
for e in entries:
    for a in e.get("exercises", []):
        page, _, anchor = a.partition("#")
        if page != "core" or anchor not in headings:
            problems.append(f"{e['id']}: no such anchor {a}")
        exercised.add(anchor)
for h in sorted(headings - exercised - INFORMATIVE):
    problems.append(f"heading without fixture: core#{h}")

# JSON mirror
mirror = SUITE / "fixtures.json"
expected = json.loads(json.dumps({"error_kinds": head["error_kinds"], "entries": entries}))  # JSON keys are strings
if not mirror.exists() or json.loads(mirror.read_text(encoding="utf-8")) != expected:
    problems.append("core/fixtures.json is stale: run python3 generate/manifest_json.py")

# spec/core.json <-> spec/core.md
vocab = json.loads(SPEC.with_suffix(".json").read_text(encoding="utf-8"))

schema = json.loads(SPEC.with_suffix(".schema.json").read_text(encoding="utf-8"))
jsonschema.Draft202012Validator.check_schema(schema)
for err in jsonschema.Draft202012Validator(schema).iter_errors(vocab):
    problems.append(f"core.json, {err.json_path}: {err.message[:200]}")
if problems:  # the comparison below relies on the structure
    print("\n".join(problems))
    sys.exit(1)


def section(title):
    m = re.search(rf"^(#+) {re.escape(title)}\n(.*?)(?=^#{{1,6}} |\Z)", re.sub(r"^```.*?^```", "", spec, flags=re.M | re.S), re.M | re.S)
    return m.group(2)


def rows(title):
    """Body rows of the section's tables whose first cell starts with code: [cells]."""
    out = []
    for line in section(title).splitlines():
        if line.startswith("| `"):
            out.append([c.strip() for c in line.strip("|").split("|")])
    return out


def ticks(cell):
    return re.findall(r"`([^`]+)`", cell)


def same(what, md, js):
    if md != js:
        problems.append(f"core.json, {what}: core.md has {md}, core.json has {js}")


def code_table():
    return {c: (cells[1].strip("—") or None, "FAIL" if "FAIL" in cells[2] else None) for cells in rows("Conformance") for c in ticks(cells[0])}


same("codes", code_table(), {c: (d["severity"], d.get("verify")) for c, d in vocab["codes"].items()})
for title, kind in (("First line", "first line"), ("Tables", "table"), ("Columns", "column"), ("Notes", "note")):
    cells = rows(title)
    keys = vocab["lines"][kind]["keys"]
    same(f"{kind} keys", sorted(k for c in cells for k in ticks(c[0])), sorted([*keys, *(k + "<dialect>" for k in vocab["lines"][kind].get("dialect_keys", {}))]))
    if kind not in ("column", "note"):
        for c in cells:
            if re.fullmatch(r"`[^`]+`", c[1]):
                same(f"default of {c[0]} on {kind}", ticks(c[1])[0], keys.get(ticks(c[0])[0], {}).get("default"))
same("keywords", sorted(k.replace("<key>", "*") for c in rows("System lines") for k in ticks(c[0])), sorted(set(vocab["lines"]) - {"first line"}))
sql = section("SQL")
same("SQL dialects", {ticks(c[0])[0]: c[1] for c in rows("SQL") if not ticks(c[0])[0].startswith("sql-")}, vocab["sql"]["dialects"])
same("types", [ticks(c[0])[0] for c in rows("Types") if c[0] != "`type`"], list(vocab["types"]))
same("meta keys", sorted(k[5:] for c in rows("Metadata") for k in ticks(c[0])), sorted(vocab["lines"]["meta-*"]["known"]))
for c in rows("Native and described data"):
    for cell, kind in ((c[1], "native"), (c[2], "described")):
        same(f"{kind} {ticks(c[0])[0]}", ticks(cell)[0] if ticks(cell) else None, vocab[kind].get(ticks(c[0])[0]))
lists = {k for line in vocab["lines"].values() for k, d in line.get("keys", {}).items() if d.get("list")}
same("list keys", sorted(ticks(re.search(r"([^.]*) are lists on the lines", section("Key-value tokens"))[1])), sorted(lists))
for name, d in vocab["kinds"].items():
    at = vocab
    d = {**d, **({"names": d["base_names"]} if "base_names" in d else {})}
    for part in d.get("names", "/").strip("/").split("/"):
        at = at.get(part) if part and isinstance(at, dict) else at
    if "names" in d and not isinstance(at, dict):
        problems.append(f"core.json: kind {name}: nothing at {d['names']}")
for line, d in vocab["lines"].items():
    for k, v in {**d.get("keys", {}), **d.get("dialect_keys", {})}.items():
        if v["kind"] not in vocab["kinds"]:
            problems.append(f"core.json: {line} {k}: no such kind {v['kind']}")
        if not set(v.get("excludes", [])) <= set(d["keys"]):
            problems.append(f"core.json: {line} {k}: excludes names no key")
params = vocab["type_params"]
for name, d in vocab["types"].items():
    if not set(d.get("params", [])) <= set(params):
        problems.append(f"core.json: type {name}: no such parameter")
    if "example" in d and "pattern" in d and not re.fullmatch(d["pattern"], d["example"]):
        problems.append(f"core.json: type {name}: the example does not match the pattern")
for d in [*vocab["kinds"].values(), *vocab["types"].values()]:
    for pattern in [*filter(None, [d.get("pattern")]), *d.get("unsafe_patterns", [])]:
        re.compile(pattern)
rules = json.dumps({k: v for k, v in vocab.items() if k != "codes"})
for c in vocab["codes"]:
    if not re.search(rf"(?<![a-z0-9-]){c}(?![a-z0-9-])", rules):
        problems.append(f"core.json: no rule uses {c}")

print("\n".join(problems) if problems else f"core: {len(entries)} fixtures, {len(codes)} codes, {len(exercised)} anchors: ok")
sys.exit(1 if problems else 0)
