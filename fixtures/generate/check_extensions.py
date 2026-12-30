#!/usr/bin/env python3
"""Checks spec/extensions.json against its schema, the core and the pages, and fixtures/extensions against both.

Run from fixtures/:  python3 generate/check_extensions.py      Needs pyyaml and jsonschema.
"""
import json
import os
import pathlib
import re
import sys

import jsonschema
import yaml
from referencing import Registry, Resource

os.chdir(pathlib.Path(__file__).resolve().parent.parent)
SPEC, SUITE = pathlib.Path("../spec"), pathlib.Path("extensions")
load = lambda p: json.loads((SPEC / p).read_text(encoding="utf-8"))
core, vocab, schema, core_schema = load("core.json"), load("extensions.json"), load("extensions.schema.json"), load("core.schema.json")
registry = Registry().with_resource(core_schema["$id"], Resource.from_contents(core_schema))
problems = [f"extensions.json, {e.json_path}: {e.message[:200]}"
            for e in jsonschema.Draft202012Validator(schema, registry=registry).iter_errors(vocab)]
if problems:
    print("\n".join(problems))
    sys.exit(1)
ticks = lambda s: re.findall(r"`([^`]+)`", s)


def slugify(text):
    return re.sub(r"[^\w\- ]", "", text.lower().strip()).replace(" ", "-")


def same(what, md, js):
    if md != js:
        problems.append(f"{what}: the page has {md}, extensions.json has {js}")


if vocab["version"] != core["version"]:
    problems.append("extensions.json and core.json differ in version")
core_types = set(core["types"])
taken = {("code", c): "core" for c in core["codes"]}
taken.update({(kind, k): "core" for kind in ("table", "column") for k in core["lines"][kind]["keys"]})
taken.update({("line", k): "core" for k in core["lines"]})
anchors, all_codes = set(), []
for name, x in vocab["extensions"].items():
    page = (SPEC / x["prose"]).read_text(encoding="utf-8")
    page = re.sub(r"^```.*?^```", "", page, flags=re.M | re.S)
    stem = pathlib.PurePosixPath(x["prose"]).stem
    anchors |= {f"{stem}#{slugify(m[1])}" for m in re.finditer(r"^#{1,6} (.+)$", page, re.M)}
    rows = [[c.strip() for c in line.strip("|").replace("\\|", "/").split("|")] for line in page.splitlines() if line.startswith("| `")]
    md_codes = {ticks(r[0])[0]: (None if r[1] == "—" else r[1], "FAIL" if r[2] == "FAIL" else None) for r in rows if len(r) == 4 and r[1] in ("WARN", "FAIL", "—")}
    same(f"{name}, codes", md_codes, {c: (d["severity"], d.get("verify")) for c, d in x["codes"].items()})
    all_codes += x["codes"]
    documented = {t for r in rows for t in ticks(r[0])} | {t.rstrip("=") for m in re.finditer(r"^#+ (.+)$", page, re.M) for t in ticks(m[1])}
    used = json.dumps({k: v for k, v in x.items() if k != "codes"})
    for c in x["codes"]:
        if not re.search(rf"(?<![a-z0-9-]){c}(?![a-z0-9-])", used):
            problems.append(f"{name}: no rule uses {c}")
    for kind in ("table", "column"):
        for k, d in x.get(kind, {}).items():
            if k not in documented and f"{k}=" not in page:
                problems.append(f"{name}: {k} is not on the page")
            if d["kind"] not in x["kinds"] and d["kind"] not in core["kinds"]:
                problems.append(f"{name}: {k}: no such kind {d['kind']}")
            if not set(d.get("types", [])) <= core_types:
                problems.append(f"{name}: {k}: unknown type")
            if d.get("invalid") and d["invalid"] not in x["codes"]:
                problems.append(f"{name}: {k}: code {d['invalid']} is not of this extension")
            for ref in ("only_with", "not_less_than"):
                if ref in d and d[ref] not in x[kind]:
                    problems.append(f"{name}: {k}: {ref} names no key")
            if taken.setdefault((kind, k), name) != name:
                problems.append(f"{name}: {kind} key {k} is taken by {taken[kind, k]}")
    for c in x["codes"]:
        if taken.setdefault(("code", c), name) != name:
            problems.append(f"{name}: code {c} is taken")
    for k, d in x.get("lines", {}).items():
        if taken.setdefault(("line", k), name) != name:
            problems.append(f"{name}: keyword {k} is taken")
        if "*" not in k:
            if k not in documented:
                problems.append(f"{name}: keyword {k} is not on the page")
            continue
        same(f"{name}, {k}", {t for t in documented if t.startswith(k.rstrip("*"))} - set(x["codes"]), {k.replace("*", n) for n in d.get("known", {})})
    if "tokens" in x:
        same(f"{name}, tokens", {t for r in rows if len(r) == 3 for t in ticks(r[0])} & set(x["tokens"]), set(x["tokens"]))
    for d in [*x["kinds"].values(), *x.get("tokens", {}).values()]:
        if "pattern" in d:
            re.compile(d["pattern"])

head, entries = yaml.safe_load_all((SUITE / "fixtures.yaml").read_text(encoding="utf-8"))
if sorted(head["error_kinds"]) != sorted(all_codes):
    problems.append("error_kinds differ from the codes of extensions.json")
ids = [e["id"] for e in entries]
files = {p.relative_to(SUITE).as_posix() for d in SUITE.iterdir() if d.is_dir() for p in d.iterdir()}
stems = {i.rsplit(".", 1)[0] + "." for i in ids}
problems += [f"duplicate entry: {i}" for i in sorted({i for i in ids if ids.count(i) > 1})]
problems += [f"file without entry: {f}" for f in sorted(files - set(ids)) if not any(f.startswith(s) for s in stems)]
problems += [f"entry without file: {i}" for i in sorted(set(ids) - files)]
used, exercised = set(), set()
for e in entries:
    x = e["expect"]
    got = set(x["warnings"]) | set(x.get("verify_errors", [])) | ({x["error_kind"]} if x.get("parse") == "fail" else set())
    used |= got
    exercised |= set(e["exercises"])
    problems += [f"{e['id']}: unknown code {c}" for c in got - set(all_codes) - set(core["codes"])]
    problems += [f"{e['id']}: no such extension {n}" for n in set(e["extensions"]) - set(vocab["extensions"])]
    problems += [f"{e['id']}: no such anchor {a}" for a in set(e["exercises"]) - anchors]
problems += [f"code without fixture: {c}" for c in all_codes if c not in used]
mirror = SUITE / "fixtures.json"
if not mirror.exists() or json.loads(mirror.read_text(encoding="utf-8")) != json.loads(json.dumps({"error_kinds": head["error_kinds"], "entries": entries})):
    problems.append("extensions/fixtures.json is stale: run python3 generate/manifest_json.py")
print("\n".join(problems) if problems else f"extensions: {len(vocab['extensions'])}, {len(entries)} fixtures, {len(all_codes)} codes: ok")
sys.exit(1 if problems else 0)
