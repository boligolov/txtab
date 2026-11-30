# Core

Status: draft · Text Tables 1

The core is what every Text Tables reader implements. It fits on this page, and a reader for it is an evening's work. Everything else is an optional [extension](#extensions) on top: constraints, aggregates, SQL, notes, charts, computed columns, external data, archives.

```
# texttables=1
# meta-source crm export
# meta-as-of 2026-11-01
# table name=orders rows=3
# column name=id type=long
# column name=placed type=date
# column name=amount type=decimal unit=USD description="Order total, VAT included"
# column name=customer title="Customer name" type=string
id,placed,amount,Customer name
1,2026-10-30,500.00,"Smith, Ann"
2,2026-10-31,550.50,"Lee, Bo"
3,2026-11-01,,"Doe, Jo"
```

The smallest useful file is a CSV with two lines on top:

```
# texttables=1
# column name=amount type=decimal unit=USD
id,amount
1,500.00
```

## Principles

- **Text Tables describes data; it does not change it.** A reader **MUST NOT** convert, reformat or substitute values. A value is the field's text after CSV unquoting; the `type` says how to interpret it.
- **A single-table file is CSV.** A CSV tool told to skip comment lines starting with `#` reads it as ordinary CSV, if the writer follows the [quoting rules](#writers). See [Compatibility](#compatibility-informative) for the exceptions.
- **Extensions only add.** An extension adds keywords, keys or column attributes; it never changes the meaning of a core line.

## File

- The file is UTF-8. A UTF-8 BOM **MAY** be present and is stripped. Bytes that are not UTF-8 are `encoding-invalid-bytes` (FAIL).
- Lines end with LF or CRLF; both, also mixed, **MUST** be accepted. A line break after the last line is optional.
- Every line is the first line, a system line, or part of a record.
- System lines always start with `#`. The prefix is not configurable.

## First line

```
# texttables=1 delim=comma quote=double
```

- Line 1 is `# texttables=<version>`, optionally followed by more `key=value` tokens. It **MUST** be ASCII (`first-line-not-ascii`, FAIL).
- A file is Text Tables if and only if line 1, after an optional BOM, starts with `# texttables=`. Any other file is plain CSV, and no rule of this specification applies to it.

| Key | Default | Meaning |
| --- | --- | --- |
| `texttables` | — | **MUST**, first token. The version: `1` |
| `delim` | `comma` | `comma`, `tab`, `semicolon`, `pipe`, or one literal character |
| `quote` | `double` | `double` (`"`), `single` (`'`), `none`, or one literal character |
| `null` | — | A string that also means null, e.g. `null=NULL` or `null=\N` |
| `tables` | — | Number of tables in the file, a non-negative integer: a claim, see [Tables](#tables) |

- `texttables=1` names the core. Extensions do not change it; only an incompatible core would be `2`. Any other value is `version-unknown` (WARN): read best-effort.
- `delim` and `quote` are single characters other than a line break, and differ from each other.
- A table key (`name`, `rows`, `header`) on line 1 is `key-misplaced` (WARN, ignored).

### Key-value tokens

The first line, `table` and `column` lines use one tokenizer:

- Tokens are separated by spaces. A token is `key=value`, split on the first `=`.
- A value with spaces is wrapped in `"`; a `"` inside is written `""`. A value without spaces is not quoted. No other escapes exist.
- A token without `=`, or an unterminated quote, is `kv-malformed` (FAIL).
- A known key with a value outside what it allows is `value-invalid` (FAIL): `header=2`, `rows=-1`, `delim=::`.
- Keys are kebab-case. Keys starting with `x-` are custom: readers ignore them silently. Any other unknown key is ignored and preserved (`key-unknown`, WARN). A repeated key: the last wins (`key-duplicate`, WARN).

## System lines

```
# keyword payload
# -- a comment
#
```

- A **system line** starts with `#` followed by a space, or is exactly `#`. A line that starts with `#` followed by any other character is not a system line: `#id,name` is a record.
- The keyword is the first token after `# `: `[a-z][a-z0-9-]*`. Anything else, other than `--`, is `keyword-malformed` (FAIL).
- `# --` starts a comment; `#` alone is an empty comment. Comments **MAY** appear anywhere after line 1. Readers ignore them; tools **MAY** drop them when rewriting a file.

| Keyword | Payload | Where |
| --- | --- | --- |
| `table` | key-value | starts a table |
| `column` | key-value | table block |
| `meta-<key>` | text to end of line | file block or table block |

Keywords starting with `x-` are custom: readers ignore them silently. Any other unknown keyword is ignored and preserved (`keyword-unknown`, WARN). Directives inside a block **MAY** appear in any order.

## Structure

```
first line        # texttables=1 …
file block        system lines describing the file
table             # table … line, table block, data
table …           more tables
```

- `# table` starts a table. The system lines after it, up to its data, are its **table block**.
- **A file without `# table` lines** has one table, provided it has data: the file block is also the table block, and `column` lines in it describe that table. To give that table a `name`, `rows` or `header=0`, write a `# table` line.
- In a file with `# table` lines, a `column` before the first of them is `column-in-file-block` (FAIL), and a record before the first of them is `data-in-file-block` (FAIL).
- `meta-*` in the file block describe the file; in a table block, that table. A table inherits nothing from the file block.

## Data

- The first line after a block that is not a system line starts the table's **data**. The data ends at the next `# table` line or at the end of the file.
- Records follow [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180) with the file's `delim` and `quote`:
  - A field that starts with the quote character is quoted. It **MAY** contain the delimiter, line breaks, and the quote character doubled. It ends at a quote followed by the delimiter, a line break or the end of the file; anything else after the closing quote, or no closing quote, is `quote-malformed` (FAIL). A line break inside a quoted field is part of the value as written: LF stays LF, CRLF stays CRLF.
  - A quote character inside an unquoted field is an ordinary character.
  - With `quote=none` nothing is quoted: a field cannot contain the delimiter or a line break.
- System lines are recognized **only at the start of a record**. A line inside a quoted field is data, whatever it starts with.
- At the start of a record, `# table` starts the next table and a comment is skipped. Any other system line there is `directive-after-data` (FAIL): directives belong in blocks.
- **Header.** With `header=1` (the default) the first record is the header row: it names the columns. With `header=0` there is none.
- Every record has as many fields as the header row (with `header=0`, as the first record); otherwise `record-arity-mismatch` (FAIL).
- An empty field, quoted or not, is null. So is a field equal to the `null=` marker. An empty line is a record with one empty field.

### Writers

- A writer **MUST** quote a first field that starts with `#`, or with spaces or tabs followed by `#`. Otherwise CSV tools drop the record as a comment, and a record that starts with `# ` reads as a system line.
- A writer **SHOULD** quote every field that contains `#`. Several CSV tools take `#` anywhere outside quotes as the start of a comment and cut the rest of the record: `1,Order #5` becomes `1,Order `.
- In a single-table file a writer **SHOULD** put every system line above the data, so that tools that can only skip the first N lines read the file.
- With `quote=none` such values cannot be written; a writer refuses them.

### Compatibility (informative)

With `#` as the comment marker, pandas (C engine), polars, DuckDB, R `read.csv`, readr, data.table, Spark, Go `encoding/csv`, Rust `csv` and Apache Commons CSV read a single-table file written by these rules.

- Pass the marker explicitly: comment skipping is off by default, and DuckDB's auto-detection is not reliable.
- pandas with `engine="python"` cuts at `#` even inside quotes. pandas switches to that engine on its own for `sep=None` and multi-character separators.
- Miller drops a record whose first value starts with `#`, even when it is quoted.
- Python `csv`, pyarrow, PostgreSQL `COPY`, SQLite `.import`, Excel and LibreOffice have no comment option: skip the system lines by count.

## Tables

```
# table name=orders rows=1200
```

| Key | Default | Meaning |
| --- | --- | --- |
| `name` | — | Table name: `[A-Za-z_][A-Za-z0-9_]*` (`table-name-invalid`, FAIL), unique in the file (`table-name-duplicate`, FAIL). A table without a name is addressed by its zero-based position. |
| `rows` | — | Number of data records, not counting the header row: a non-negative integer |
| `header` | `1` | `1`: the data starts with a header row; `0`: it does not. Anything else is `value-invalid` (FAIL). |

A first-line key (`texttables`, `tables`) on a `# table` line is `key-misplaced` (WARN, ignored).

**Counts are claims.** `rows=` and the first line's `tables=` are optional. They let a reader know the size of the data before reading it, and notice a truncated file. When present they **MUST** be true:

- a different number of records is `rows-mismatch`; a different number of tables is `tables-mismatch`;
- both are WARN on read and FAIL in a validator ([Conformance](#conformance));
- a tool that adds or removes records updates `rows=` or drops it.

## Columns

```
# column name=amount type=decimal unit=USD description="Order total, VAT included"
```

`column` lines are optional, and may describe only some columns. Each described column has one `column` line; two lines for the same column: the last wins (`column-duplicate`, WARN).

| Attribute | Meaning |
| --- | --- |
| `name` | Identifier: `[A-Za-z_][A-Za-z0-9_]*` (`column-name-invalid`, FAIL). **MUST** with `header=1` (`column-missing-name`, FAIL). |
| `title` | The header cell's text when it is not a valid `name`: `title="Сумма, руб."` |
| `description` | Free text |
| `type` | One of the [types](#types). **SHOULD** be set. Any other value is `type-unknown` (WARN): the column has no type. |
| `unit` | Unit of measurement or currency, see [Units](#units) |
| `index` | Zero-based position, a non-negative integer. **MUST** with `header=0` (`column-missing-index`, FAIL); ignored with `header=1`. |

- **Binding with `header=1`:** a column binds to the header cell equal to its `title`, or to its `name` when it has no `title`. The order of `column` lines means nothing. If several cells match, the first wins. A column that matches no cell is reported (`column-title-header-mismatch` or `column-name-header-mismatch`, WARN).
- **Binding with `header=0`:** by `index`. An `index` beyond the record width is `column-count-mismatch` (WARN).
- Attributes starting with `x-` are custom and ignored silently. Any other unknown attribute is ignored and preserved (`column-unknown-attribute`, WARN).

### Types

| `type` | Values, as written in the file |
| --- | --- |
| `string` | Any text |
| `int` | Integer, 32-bit signed: `-12` |
| `long` | Integer, 64-bit signed |
| `decimal` | Exact decimal, `.` as the separator, no grouping: `-1234.50` |
| `float` | 32-bit IEEE 754: `1.5`, `-2.5e-3` |
| `double` | 64-bit IEEE 754 |
| `boolean` | `true`, `false`, `1`, `0` |
| `date` | ISO 8601: `2026-11-01` |
| `time` | ISO 8601: `14:30:00` |
| `datetime` | ISO 8601: `2026-11-01T14:30:00Z` |
| `uuid` | `0f8fad5b-d9cb-469f-a165-70867728950e` |
| `binary` | Base64 |

Values in other notations — `31.12.2026`, `1 234,56`, `да`/`нет` — are described by the `formats` extension, or typed `string`.

### Units

| Form | Meaning |
| --- | --- |
| `unit=kg`, `unit=ms`, `unit=%` | Unit of measurement |
| `unit=USD` | Money: an ISO 4217 code, three uppercase letters, case-sensitive |
| `unit=EUR/kg` | Per unit |
| `unit=@cur` | Per row: the unit is the value of column `cur` in the same row. `cur` **MUST** be a declared column (`unit-unknown-column`, FAIL). |

Values are never converted. Consumers **MUST NOT** add up money in different currencies; with `unit=@<column>` they group by that column first.

## Metadata

```
# meta-source sales_db.orders
# meta-as-of 2026-11-01
```

- `meta-<key>`: the key is kebab-case; the payload is raw text to the end of the line, without quoting or escapes. Leading and trailing spaces are not part of it. An empty payload makes a flag.
- A key is unique per block; on a repeat the last wins (`meta-duplicate`, WARN). Any key **MAY** be used.

| Keyword | Meaning |
| --- | --- |
| `meta-source` | Where the data comes from: system, table, export |
| `meta-comment` | What the dataset is |
| `meta-grain` | What one row is: `one row per order per day` |
| `meta-as-of` | The moment the data reflects (ISO 8601) |
| `meta-exported`, `meta-created` | When the data was exported, when the file was written (ISO 8601) |
| `meta-author`, `meta-license`, `meta-tool`, `meta-tags` | Author, license identifier, writing tool, comma-separated tags |

## Extensions

An extension adds keywords, keys or column attributes. A core reader ignores them with the warnings above and reads everything else exactly as it would without them. An extension **MUST NOT** change how inline data is read: the per-table `delim`, `quote` and `null` of the external-data extension apply only to external files. A file does not declare its extensions: its lines show what it uses.

| Extension | Adds | Now in |
| --- | --- | --- |
| constraints | `required`, `unique`, `enum`, `min`, `max`, `len-min`, `len-max`, `pattern`, `default` | [columns.md](columns.md#constraints) |
| formats | `format=` for non-ISO dates and numbers, `example=`, `separator=` | [columns.md](columns.md) |
| analytics | `role`, `agg`, `order`; `agg-*` lines | [columns.md](columns.md#analytical-role), [aggregates.md](aggregates.md) |
| relations | `references=` | [columns.md](columns.md#relations-references) |
| external data | `reference=`, per-table `delim`/`quote`/`null`, `encoding=` of external files | [tables.md](tables.md#reference--external-data) |
| sizes | `columns=`, `data-size=` | [tables.md](tables.md) |
| notes | `note`, `link`, `link=` | [notes.md](notes.md) |
| SQL | `sql-pre-data`, `sql-post-data`, `sql-dql` | [sql.md](sql.md) |
| charts | `chart` | [charts.md](charts.md) |
| computed columns | `formula=`, `materialized=` | [columns.md](columns.md#computed-columns-formula) |
| archive | `.txtab.zip`, `storage=columns` | [archive.md](archive.md) |

An extension that moves data out of the file (external data, archive) leaves a core reader with a table that has a description but no data.

## Conformance

- A **reader** implements this page. It **MUST** reject a file on a FAIL and **MUST NOT** reject it on a WARN.
- A **writer** produces files a reader accepts without FAIL, and **SHOULD** produce them without warnings.
- A **validator** (`txtab verify`) is a reader that also fails on the warnings marked → FAIL below.

| Code | Severity | Verify |
| --- | --- | --- |
| `encoding-invalid-bytes` | FAIL | |
| `first-line-not-ascii` | FAIL | |
| `kv-malformed` | FAIL | |
| `value-invalid` | FAIL | |
| `keyword-malformed` | FAIL | |
| `column-in-file-block`, `data-in-file-block` | FAIL | |
| `directive-after-data` | FAIL | |
| `quote-malformed` | FAIL | |
| `record-arity-mismatch` | FAIL | |
| `table-name-invalid`, `table-name-duplicate` | FAIL | |
| `column-name-invalid`, `column-missing-name`, `column-missing-index` | FAIL | |
| `unit-unknown-column` | FAIL | |
| `rows-mismatch`, `tables-mismatch` | WARN | → FAIL |
| `version-unknown` | WARN | |
| `key-unknown`, `key-duplicate`, `key-misplaced` | WARN | |
| `keyword-unknown`, `meta-duplicate` | WARN | |
| `column-unknown-attribute`, `column-duplicate`, `type-unknown` | WARN | |
| `column-name-header-mismatch`, `column-title-header-mismatch`, `column-count-mismatch` | WARN | |
