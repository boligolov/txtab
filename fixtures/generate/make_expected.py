#!/usr/bin/env python3
"""Writes the expected files of sql/ and write/ with the Python library, and what sql/fixtures.yaml says about dialects.

Run from fixtures/:  python3 generate/make_expected.py [--check]
Needs a checkout of txtab-python next to this repository, or $TXTAB_PYTHON, and pyyaml. Read the difference before you
commit it: the files are what every library has to produce. --check only compares, and exits 1 on a difference.
Afterwards run manifest_json.py.
"""
import os
import pathlib
import sys

import yaml

os.chdir(pathlib.Path(__file__).resolve().parent.parent)
sys.path.insert(0, str(pathlib.Path(os.environ.get("TXTAB_PYTHON", "../../txtab-python")) / "src"))
sys.path.insert(0, str(pathlib.Path(os.environ.get("TXTAB_PYTHON", "../../txtab-python")) / "tests"))
import suites  # noqa: E402
from txtab.ddl import RULES  # noqa: E402

check, different = "--check" in sys.argv, []


def put(path: pathlib.Path, data):
    old = path.read_bytes() if path.exists() else None
    if old == data:
        return
    different.append(path.as_posix())
    if not check:
        path.unlink() if data is None else path.write_bytes(data)


for suite in ("sql", "write"):
    manifest = pathlib.Path(suite) / "fixtures.yaml"
    text = manifest.read_text(encoding="utf-8")
    comments = [x for x in text.splitlines() if x.startswith("#")]
    head, entries = yaml.safe_load_all(text)
    for e in entries:
        path = pathlib.Path(suite) / e["id"]
        if suite == "write":
            out = suites.written(e, path)
            if (out is None) != bool(e.get("error")):
                sys.exit(f"{path}: {'refused' if out is None else 'not refused'}")
            target = path if e["id"].startswith("new/") else path.with_suffix(".expected.txtab")
            put(target, out)
            continue
        refused, reported = [], []
        for d in RULES:
            out, notes = suites.sql(path, d, e.get("schemas", False))
            put(path.with_suffix(f".{d}.sql"), out)
            (refused if out is None else reported if notes else []).append(d)
        e.pop("refused", None), e.pop("reported", None)
        e |= {"refused": refused} if refused else {}
        e |= {"reported": reported} if reported else {}
    new = "\n".join(comments) + "\n" + yaml.safe_dump(head, sort_keys=False) + "---\n" + yaml.safe_dump(entries, allow_unicode=True, sort_keys=False, width=200)
    put(manifest, new.encode("utf-8"))
print(f"{len(different)} files {'differ' if check else 'written'}")
for f in different if check else ():
    print("  " + f)
sys.exit(bool(check and different))
