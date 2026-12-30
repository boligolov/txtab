# Core fixtures (Text Tables 1)

The conformance suite for the [core](../../spec/core.md). A core reader **MUST** pass every fixture here; extensions get suites of their own. The rest of [`fixtures/`](../README.md) is the 0.1 corpus, kept while implementations move to Text Tables 1.

## Layout

```
core/
├── valid/          ← parse ok, possibly with warnings
├── invalid/        ← parse fail: one FAIL code each
├── not-txtab/      ← files that must NOT be recognised as Text Tables
├── fixtures.yaml   ← manifest: the expected outcome per fixture
└── fixtures.json   ← its JSON mirror, for runners without a YAML parser
```

Naming, byte-exact inputs and the rules (fixtures are spec, one concern per fixture, never deleted, only superseded) are those of [`fixtures/README.md`](../README.md). Fixtures here use only core features. An unknown keyword or attribute is a made-up name (`frobnicate`, `widget=`), never one an extension defines, so a reader that also implements extensions passes the suite unchanged.

## Manifest

Two YAML documents, as in the 0.1 corpus: `{error_kinds: [...]}`, which **MUST** equal the code table in [spec/core.md](../../spec/core.md#conformance), then the list of entries. `id` is the path under `core/`.

```yaml
- id: valid/001_minimal.txtab
  exercises: [core#first-line, core#structure, core#columns]
  expect:
    parse: ok
    warnings: []
    version: '1'
    table_count: 1
    tables:
    - name: null
      rows: null
      rows_read: 1
      header: 1
      header_cells: [id, amount]
      records:
        0: ['1', '500.00']
      bindings: {amount: 1}
      attrs:
        amount: {type: decimal, unit: USD}
```

| Field | Meaning |
| --- | --- |
| `exercises` | Anchors `core#<heading>` of `spec/core.md` |
| `recognized` | `false` for `not-txtab/`; absent means `true` |
| `parse`, `error_kind` | `ok` or `fail`; with `fail`, the one FAIL code |
| `warnings` | WARN codes as a multiset, in any order; `[]` means none |
| `verify` | `fail` when a validator fails the file: a WARN it escalates (`rows-mismatch`, `delim-missing`, `page-mismatch` …) or a code in `verify_errors`; absent means the same as `parse` |
| `verify_errors` | Codes only a validator reports (`primary-key-violation`, `constraint-violation`, `type-mismatch`), one per report; absent means none |
| `superseded_by` | The entry that replaces an obsolete fixture; runners skip an entry that has it |
| `version` | The `texttables=` value as written |
| `first_line` | Spot checks of first-line values **as written**: `delim: tab`; the list key `null` as a list: `null: [NULL]` |
| `meta` | File-block `meta-*`, by key without `meta-`; spot check, `{}` means none |
| `table_count` | Number of tables, the implicit one included |
| `notes` | All notes in file order, each with `table` (index, `null`: the file block), `col`, `row` (the index of the record it is about, resolved; `null`: none), `text`, and the other keys it has; `key` as a list |
| `sql` | All usable `sql-*` lines in file order: `table`, `keyword`, `dialect` as written, and `statement` or `reference` |
| `tables[k]` | Spot checks of table `k`, zero-based, with the fields below |

| Table field | Meaning |
| --- | --- |
| `name`, `rows`, `header` | As declared; `null` when absent (`header` defaults to `1`) |
| `rows_read` | Records actually read, header row not counted; `null` for a `reference=` table whose file was not read |
| `header_cells` | The header row's cells after unquoting |
| `records` | `{index: [values]}`: data records by zero-based index, after unquoting and unescaping; `null` is a null value |
| `bindings` | `{column name: header position}`, or `null` for a column bound to no cell |
| `attrs` | `{column name: {attribute: value}}`, values as written after token unquoting; the list keys `null`, `true`, `false` as lists |
| `primary_key` | Column names as declared; `null` when absent or unresolved |
| `foreign_keys` | Resolved foreign keys `{columns, table, target}`, with `on_delete` when written, from `references=` and `foreign-key` lines, in any order; unresolved ones are left out |
| `unique`, `index` | The resolved `unique` and `index` lines: lists of column names, in file order |
| `labels` | `{column name: {value: label}}` from `value` lines |
| `meta` | The table's own `meta-*` (for the implicit table: the file block's); `{}` means none |

## Checks

From `fixtures/` (needs `pip install pyyaml jsonschema`):

```sh
python3 generate/manifest_json.py   # writes fixtures.json next to each fixtures.yaml
python3 generate/check_core.py      # files ↔ entries, codes ↔ spec/core.md ↔ spec/core.json, coverage
```

External files of a fixture sit next to it as companions, `NNN_<slug>.<name>` (a file or a directory, see [`fixtures/README.md`](../README.md#naming)). `check_core.py` fails when a file is neither an entry nor a companion of one, when an entry has no file, when `superseded_by` names no entry, when `error_kinds` differs from the code table in `spec/core.md`, when a code has no fixture, when an `exercises` anchor is not a heading of `spec/core.md`, when a normative heading has no fixture, when `fixtures.json` is stale, or when the vocabulary [`spec/core.json`](../../spec/core.json) and `spec/core.md` differ in codes, keywords, keys, defaults or types, or when `core.json` does not fit [`core.schema.json`](../../spec/core.schema.json).
