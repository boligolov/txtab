# Test fixtures

The shared corpus that drives every implementation's tests. Defined once, here; implementation-agnostic.

**Suites.** [`core/`](core/README.md) is the conformance suite of the Text Tables 1 [core](../spec/core.md). [`extensions/`](extensions/README.md) has the suites of its [extensions](../spec/core.md#extensions). [`sql/`](sql/README.md) and [`write/`](write/README.md) are for libraries: the SQL for each database, new and changed files. Everything else in this directory is the 0.1 corpus described below. It stays unchanged while the implementations move to Text Tables 1.

## Purpose

- **Parity.** Implementations MUST agree on every fixture's outcome. A divergence is a bug in one of them or a gap in the spec — both get fixed.
- **Spec coverage.** Every normative rule in [`spec/0.1/`](../spec/0.1/README.md) has at least one fixture.
- **Regression net.** Fixtures are stable. Once added they are never deleted, only superseded.

## Layout

```
fixtures/
├── core/                 ← Text Tables 1 core suite, own manifest (core/README.md)
├── extensions/           ← Text Tables 1 extensions, own manifest (extensions/README.md)
├── sql/                  ← SQL from a description, per dialect (sql/README.md)
├── write/                ← new files, and files before and after a change (write/README.md)
├── text/
│   ├── valid/            ← parse ok, possibly with warnings
│   └── invalid/          ← parse fail (FAIL codes only)
├── archive-src/          ← hand-written sources of archive fixtures
│   └── <valid|invalid>/NNN_<slug>/
├── archive/
│   ├── valid/            ← generated .txtab.zip
│   └── invalid/
├── not-txtab/            ← files that must NOT be recognised as Text Tables
├── generate/             ← deterministic generators (archives) and the one-time ExCSV port script
└── fixtures.yaml         ← manifest: expected outcome per fixture
```

Implementations **MUST NOT** copy fixtures; they read this tree (submodule, symlink or path).

## Naming

- `NNN_<slug>.txtab`; `NNN` is a zero-padded serial **per directory**, never reused; `<slug>` is short snake_case.
- A fixture may have companion files: every file or directory in the same directory whose name starts with `NNN_<slug>.` belongs to it:
  - `text/valid/031_reference_csv_tsv.txtab`
  - `text/valid/031_reference_csv_tsv.orders.csv` ← `reference=031_reference_csv_tsv.orders.csv`
  - `text/valid/031_reference_csv_tsv.events.tsv`
  - `text/valid/036_columns_outside_archive.orders/` ← `reference=036_columns_outside_archive.orders/ storage=columns`
- Archive sources: `archive-src/valid/004_columns_sectioned/` holds the main file and its data; the generator writes `archive/valid/004_columns_sectioned.txtab.zip`.
- Byte-exact inputs (BOMs, UTF-16, invalid bytes, CRLF) are committed as bytes; `.gitattributes` marks `fixtures/**` as `-text`.

An obsolete fixture gets `superseded_by:` in the manifest; the file stays.

## Manifest (`fixtures.yaml`)

The manifest is the source of truth; runners walk it, not the directory. It is a two-document YAML stream: the first document is `{error_kinds: [...]}` — the list of codes, which **MUST** equal the registry in [`spec/0.1/errors.md`](../spec/0.1/errors.md); the second is the list of entries.

```yaml
- id: text/valid/001_minimal.txtab
  exercises: [file-structure#layout, tables#rows]
  expect:
    parse: ok
    warnings: []
    prefix: "#"
    version: "0.1"
    tables:
      - { name: null, rows: 2, storage: rows }

- id: text/valid/031_reference_csv_tsv.txtab
  exercises: [tables#reference--external-data, tables#encoding]
  expect:
    parse: ok
    warnings: []
    tables:
      - { name: orders, rows: 3, reference: 031_reference_csv_tsv.orders.csv, delim: comma, encoding: windows-1251 }
      - { name: events, rows: 2, reference: 031_reference_csv_tsv.events.tsv, delim: tab }
    open:
      orders: { rows_read: 3, warnings: [] }

- id: text/invalid/014_tables_mismatch_fewer.txtab
  exercises: [first-line#tables]
  expect:
    parse: fail
    error_kind: tables-mismatch
    tables_read: 1

- id: text/valid/024_rows_fewer_recovery.txtab
  exercises: [file-structure#count-mismatch-and-recovery]
  expect:
    parse: ok
    warnings: [rows-mismatch]
    verify: fail
    tables:
      - { name: a, rows_read: 1 }
      - { name: b, rows_read: 2 }

- id: not-txtab/002_excsv_header.excsv
  exercises: [introduction#conformance]
  expect:
    recognized: false
```

| Field | Meaning |
| --- | --- |
| `id` | Path under `fixtures/`; stable identifier |
| `exercises` | Spec anchors `<file>#<heading>` the fixture covers; a CI script lists spec sections with no fixture. There is no separate feature catalog: coverage is measured against the spec itself. |
| `expect.recognized` | `false` for `not-txtab/` fixtures; absent means `true` |
| `expect.parse` | `ok` or `fail` |
| `expect.error_kind` | Required with `parse: fail`: one FAIL code |
| `expect.warnings` | WARN codes, in any order; `[]` means none allowed |
| `expect.verify` | `fail` when `txtab verify` must escalate (`rows-mismatch`, `columns-mismatch`); absent means same as parse |
| `expect.tables_read` | With `tables-mismatch`: how many tables the parser returns |
| `expect.prefix`, `version`, `encoding` | Spot checks on the first line and detection |
| `expect.tables` | Per-table spot checks: `name`, `rows`, `rows_read`, `storage`, `reference`, `columns`, `delim`, `encoding`, `meta`, `aggregates`, … — only what the fixture is about |
| `expect.sql` | Counts by section (`pre_data`, `post_data`, `dql`) and dialects |
| `expect.apply` | `{ target: <dialect>, order: [...line numbers...], warnings: [...], references: [...paths read...] }` for SQL selection; `order` lists the lines that produced SQL (a missing `reference=` script is skipped) |
| `expect.open` | Per-table outcome of resolving `reference=` (`rows_read`, `warnings`) |
| `expect.comment` | Archive comment checks: `kept_tables`, `truncated`, `levels` |
| `ported_from` | `excsv:<old id>` for fixtures converted from the ExCSV corpus (informative) |
| `superseded_by` | Runners skip the fixture; the file stays |

Spot checks are deliberately light: enough to catch silent mis-parsing, not full output comparison.

## Source-controlled vs generated

- `text/` and `not-txtab/`: hand-written, committed as-is.
- `archive/`: generated by `generate/make_archives.py` from `archive-src/`, never hand-written. Invalid archives (wrong entry order, unsupported method, encryption flag, broken `.col` files) are produced by the generator. Generation **MUST** be deterministic — fixed timestamps, stable entry order — so CI can regenerate and assert no diff.

## Inventory

`fixtures.yaml` is the inventory; `fixtures.json` is its JSON mirror for runners without a YAML parser (Go's standard library), written by `generate/manifest_json.py` — regenerate it with every change to the manifest. Today:

| Directory | Fixtures | Notes |
| --- | --- | --- |
| `text/valid` | 116 | |
| `text/invalid` | 60 | |
| `not-txtab` | 5 | empty, ExCSV, plain CSV, UTF-16 without BOM, no space after the prefix |
| `archive` | 29 | 19 valid, 10 invalid; generated by `generate/make_archives.py` from `archive-src/` |

Codes from `spec/0.1/errors.md` without a fixture yet: the verify-time or best-effort warnings `agg-mismatch`, `computed-stale`, `ddl-column-mismatch`. CI lists uncovered codes and spec anchors.

## Origin

Fixtures 001–071 (valid) and 001–033 (invalid) were converted from the ExCSV corpus by `generate/port_excsv.py`, a one-time script kept for reference, and reviewed by hand.

## Rules

- **Fixtures are spec.** A fixture's expectation is normative. If implementations disagree, the spec decides; if the spec doesn't, the spec and the manifest are updated together.
- **Negative fixtures name their code.** `parse: fail` without `error_kind` is not allowed.
- **Smallest viable size; one concern per fixture.**
- **Deterministic generation** for everything under `archive/`.
- **No secrets, no real personal data.**

## Implementations

| Implementation | Runner | Result |
| --- | --- | --- |
| TypeScript, `website/src/lib/txtab` (the playground) | `npm run fixtures` in `website/` | 208 / 208 |
| [txtab-python](https://github.com/boligolov/txtab-python) | `pytest` or `python tests/fixtures_runner.py` | 208 / 208 |
| [txtab-golang](https://github.com/boligolov/txtab-golang) | `go test ./...` (reads `fixtures.json`) | 208 / 208 |

All three find the corpus at `../texttables/fixtures` (sibling checkouts) or `$TXTAB_FIXTURES`.
