#!/usr/bin/env python3
"""Checks the core suite (fixtures/core) against spec/core.md.

Run from fixtures/:  python3 generate/check_core.py
- every file under core/{valid,invalid,not-txtab} has exactly one manifest entry, or is a companion of one
  (NNN_<slug>.*, see fixtures/README.md), and every entry a file; superseded_by names an entry;
- error_kinds equals the code table of spec/core.md (Conformance), and every code has a fixture;
- every `exercises` anchor is a heading of spec/core.md, and every normative heading has a fixture;
- fixtures.json mirrors fixtures.yaml.
Exits 1 on any problem.
"""
import json
import os
import pathlib
import re
import sys

import yaml

os.chdir(pathlib.Path(__file__).resolve().parent.parent)
SUITE = pathlib.Path("core")
SPEC = pathlib.Path("../spec/core.md")
INFORMATIVE = {"core", "principles", "compatibility-informative"}  # headings that need no fixture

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

print("\n".join(problems) if problems else f"core: {len(entries)} fixtures, {len(codes)} codes, {len(exercised)} anchors: ok")
sys.exit(1 if problems else 0)
