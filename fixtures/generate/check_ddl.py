#!/usr/bin/env python3
"""Checks spec/ddl.json against its schema and spec/core.json: every type of the core has a rule in every dialect.

Run from fixtures/:  python3 generate/check_ddl.py      Needs jsonschema.
"""
import json
import pathlib
import re
import sys

import jsonschema

SPEC = pathlib.Path(__file__).resolve().parents[2] / "spec"
load = lambda p: json.loads((SPEC / p).read_text(encoding="utf-8"))
core, rules, schema = load("core.json"), load("ddl.json"), load("ddl.schema.json")
problems = [f"{e.json_path}: {e.message[:200]}" for e in jsonschema.Draft202012Validator(schema).iter_errors(rules)]
if not problems:
    want = {*core["types"], "array"} | {f"{t} unsigned" for t, d in core["types"].items() if "unsigned_max" in d}
    for name, d in rules["dialects"].items():
        if name not in core["sql"]["dialects"]:
            problems.append(f"{name}: not a dialect of the core")
        elif d["name"] != core["sql"]["dialects"][name]:
            problems.append(f"{name}: called {d['name']} here, {core['sql']['dialects'][name]} in the core")
        if set(d["types"]) != want:
            problems.append(f"{name}: types differ from the core: {sorted(set(d['types']) ^ want)}")
        for t, r in d["types"].items():
            params = {"type"} if t == "array" else set(core["types"][t.split()[0]].get("params", []))
            r = [x if isinstance(x, dict) else {"sql": x} for x in (r if isinstance(r, list) else [r])]
            if any(k in r[-1] for k in ("with", "max", "key")):
                problems.append(f"{name}, {t}: the last rule does not fit everything")
            for x in r:
                used, given = set(re.findall(r"{(\w+)}", x["sql"])), set(x.get("with", []))
                given |= {"scale"} if "precision" in given else set()
                if not (given | set(x.get("max", {}))) <= params or not used <= given | ({"type"} if t == "array" else set()):
                    problems.append(f"{name}, {t}: a parameter the rule does not have: {x}")
print("\n".join(problems) if problems else f"ddl: {len(rules['dialects'])} dialects, {len(want)} types: ok")
sys.exit(bool(problems))
