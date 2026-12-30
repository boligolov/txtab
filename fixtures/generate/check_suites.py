#!/usr/bin/env python3
"""Checks the suites sql/ and write/: every file has an entry, every entry its files, the JSON mirrors agree, anchors exist.

Run from fixtures/:  python3 generate/check_suites.py      Needs pyyaml.
"""
import json
import os
import pathlib
import re
import sys

import yaml

os.chdir(pathlib.Path(__file__).resolve().parent.parent)
SPEC, problems = pathlib.Path("../spec"), []
slug = lambda s: re.sub(r"[^\w\- ]", "", s.lower().strip()).replace(" ", "-")


def anchors(page):
    prose = re.sub(r"^```.*?^```", "", (SPEC / page).read_text(encoding="utf-8"), flags=re.M | re.S)
    return {slug(m[1]) for m in re.finditer(r"^#{1,6} (.+)$", prose, re.M)}


pages = {"core": anchors("core.md"), "ddl": anchors("ddl.md")}
dialects = json.loads((SPEC / "ddl.json").read_text(encoding="utf-8"))["dialects"]
extensions = json.loads((SPEC / "extensions.json").read_text(encoding="utf-8"))["extensions"]
total = 0
for suite in ("sql", "write"):
    d = pathlib.Path(suite)
    head, entries = yaml.safe_load_all((d / "fixtures.yaml").read_text(encoding="utf-8"))
    if json.loads((d / "fixtures.json").read_text(encoding="utf-8")) != {**head, "entries": entries}:
        problems.append(f"{suite}: fixtures.json differs from fixtures.yaml")
    want = {"README.md", "fixtures.yaml", "fixtures.json"}
    for e in entries:
        i, stem = e["id"], e["id"].removesuffix(".txtab")
        want |= {f"{stem}.{x}.sql" for x in dialects if x not in e.get("refused", [])} if suite == "sql" else set()
        want |= {f"{stem}.expected.txtab"} if i.startswith("edit/") and not e.get("error") else set()
        want |= set() if i.startswith("new/") and e.get("error") else {i}
        for a in e["exercises"]:
            page, _, anchor = a.partition("#")
            if not (page in extensions and not anchor or page in pages and (not anchor or anchor in pages[page])):
                problems.append(f"{suite}/{i}: no such heading: {a}")
    total += len(entries)
    ids = [e["id"] for e in entries]
    problems += [f"{suite}/{i}: twice" for i in {i for i in ids if ids.count(i) > 1}]
    there = {p.relative_to(d).as_posix() for p in d.rglob("*") if p.is_file()}
    problems += [f"{suite}/{f}: no such file" for f in sorted(want - there)]
    problems += [f"{suite}/{f}: no entry" for f in sorted(there - want) if not re.search(r"\.(schema\.sql|data\.csv)$", f)]
print("\n".join(problems) if problems else f"sql, write: {total} fixtures: ok")
sys.exit(bool(problems))
