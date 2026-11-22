#!/usr/bin/env python3
"""Writes fixtures.json, the JSON mirror of fixtures.yaml, for runners without a YAML parser (Go's standard library).

Run from fixtures/:  python3 generate/manifest_json.py
fixtures.yaml stays the source of truth; regenerate after every change and commit both. CI checks they agree.
"""
import json
import os
import pathlib

import yaml

os.chdir(pathlib.Path(__file__).resolve().parent.parent)
with open("fixtures.yaml", encoding="utf-8") as f:
    head, entries = yaml.safe_load_all(f)
with open("fixtures.json", "w", encoding="utf-8", newline="\n") as f:
    json.dump({"error_kinds": head["error_kinds"], "entries": entries}, f, ensure_ascii=False, indent=1)
    f.write("\n")
print(f"fixtures.json: {len(entries)} entries")
