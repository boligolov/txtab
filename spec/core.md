# Core

Status: draft · Text Tables 1

A plain text table that carries what people need to know about it: columns and units, [notes](#notes) for people and programs, and the [SQL](#sql) that goes with it.

The core is what every Text Tables reader implements. It fits on this page, and a reader for it is an evening's work. Everything else is an optional [extension](#extensions) on top: constraints, formats, aggregates, sizes, links, archives. The same rules as data, for programs: [core.json](core.json), see [Vocabulary](#vocabulary).

```
# texttables=1
# meta-source crm export
# meta-as-of 2026-11-01
# table name=orders rows=3 primary-key=id
# column name=id type=long
# column name=placed type=date
# column name=amount type=decimal unit=USD description="Order total, VAT included"
# column name=customer title="Customer name" type=string
# note col=amount Empty until the invoice is issued
# sql-dql postgres SELECT id, placed, amount, customer FROM orders WHERE placed >= '2026-10-30'
id;placed;amount;Customer name
1;2026-10-30;500.00;Smith, Ann
2;2026-10-31;550.50;Lee, Bo
# note Paid twice, refund pending
3;2026-11-01;;Doe, Jo
```

An existing CSV becomes a Text Tables file with two lines on top; its delimiter is written down:

```
# texttables=1 delim=comma
# column name=amount type=decimal unit=USD
id,amount
1,500.00
```

A file can also describe a CSV it does not contain, without touching it:

```
# texttables=1
# table name=orders reference=orders.csv delim=comma primary-key=id
# column name=id type=long
# column name=amount type=decimal unit=USD
```

## Principles

- **Text Tables describes data; it does not change it.** A reader **MUST NOT** convert, reformat or substitute values. A value is the field's text after CSV unquoting, and after [unescaping](#escapes) where a column asks for it; the `type` says how to interpret it.
- **A single-table file is CSV.** A CSV tool told the delimiter and to skip comment lines starting with `#` reads it as ordinary CSV, if the writer follows the [quoting rules](#writers). See [Compatibility](#compatibility-informative) for the exceptions.
- **An export is described as it is.** A file describes CSV files next to it ([External data](#external-data)) with their own delimiter, encoding, null markers and boolean tokens, without rewriting them.
- **Extensions only add.** An extension adds keywords, keys or column attributes; it never changes the meaning of a core line.

## Native and described data

Text Tables is two things: a format to store tables in, and a way to describe CSV and TSV files that already exist. Where the data is decides which rules it follows; nothing declares it.

| | Native: in the `.txtab` file | Described: a file named by `reference=` |
| --- | --- | --- |
| `delim` when not written | `semicolon` | `comma`, and `delim-missing` is reported |
| `quote` when not written | `double` | `double` |
| Records | one per line | a quoted field **MAY** contain line breaks |
| Encoding | UTF-8 | `encoding=`, UTF-8 when not written |
| Lines starting with `# ` | system lines | records |

- **Native data has defaults.** The format is ours, so what is not written is known: a file written from scratch or converted to Text Tables needs no dialect keys. One file can hold native and described tables.
- **Described data is stated.** The format is someone else's, so its delimiter **MUST** be written, on the `# table` line or on the first line: a file read with the wrong delimiter becomes one column without an error. Without it a reader uses `comma` and reports `delim-missing` (WARN, FAIL in a validator), once per table. A `reference=` that ends with `/` names a directory and needs no delimiter.
- **A CSV with system lines put on top** is native data in a dialect of its own, and writes that dialect: `delim=comma`. If it does not, a reader still uses `semicolon`. When the table's first record is then a single unquoted field that contains a comma, a tab or a `|`, that is `delim-missing` as well. A real one-column table with such a header quotes it.
- **A writer** that creates a file or converts data to Text Tables **SHOULD** use the native form throughout: no `delim` or `quote`, nulls as [Writers](#writers) says, values in the notation of their [type](#types), booleans as `true` and `false`, line breaks through [`escape=backslash`](#escapes). A tool that describes existing data leaves the data as it is and writes down how it differs.

## File

- The file is UTF-8. A UTF-8 BOM **MAY** be present and is stripped. Bytes that are not UTF-8, and U+0000, are `encoding-invalid-bytes` (FAIL). Files named by [`reference=`](#external-data) have encodings of their own.
- Lines end with LF or CRLF; both, also mixed, **MUST** be accepted. A line break after the last line is optional.
- Every line is the first line, a system line, or a record: a value in the file never contains a line break ([Data](#data)).
- System lines always start with `#`. The prefix is not configurable.

## First line

```
# texttables=1 delim=tab null=NULL
```

- Line 1 is `# texttables=<version>`, optionally followed by more `key=value` tokens. It **MUST** be ASCII (`first-line-not-ascii`, FAIL).
- A file is Text Tables if and only if line 1, after an optional BOM, starts with `# texttables=`. Any other file is plain CSV, and no rule of this specification applies to it.

| Key | Default | Meaning |
| --- | --- | --- |
| `texttables` | — | **MUST**, first token. The version: `1` |
| `delim` | `semicolon` for native data | `comma`, `tab`, `semicolon`, `pipe`, or one literal character |
| `quote` | `double` | `double` (`"`), `single` (`'`), `none`, or one literal character |
| `null` | — | A null marker; may repeat: `null=NULL null=\N`. See [Null](#null) |
| `tables` | — | Number of tables in the file, a non-negative integer: a claim, see [Tables](#tables) |

- `texttables=1` names the core. Extensions do not change it; only an incompatible core would be `2`. Any other value is `version-unknown` (WARN): read best-effort.
- `delim` may be left out for native data only: see [Native and described data](#native-and-described-data).
- `delim` and `quote` are single characters other than a line break. The two a table is read with differ from each other (`value-invalid`, FAIL).
- `delim`, `quote` and `null` are the defaults for every table; a `# table` line can override them ([Tables](#tables)).
- A table-only key (`name`, `schema`, `sql-name`, `description`, `rows`, `header`, `primary-key`, `reference`, `encoding`) on line 1 is `key-misplaced` (WARN, ignored).

### Key-value tokens

The first line, `table`, `column`, `foreign-key`, `unique`, `index` and `page` lines use one tokenizer:

- Tokens are separated by spaces. A token is `key=value`, split on the first `=`.
- A value with spaces is wrapped in `"`; a `"` inside is written `""`. A value without spaces is not quoted. No other escapes exist.
- A token without `=`, a token without a key (`=5`), an unterminated quote, or text right after a closing quote (`a="x"y`) is `kv-malformed` (FAIL).
- A known key with a value outside what it allows is `value-invalid` (FAIL): `header=2`, `rows=-1`, `delim=::`.
- Keys are kebab-case. Keys starting with `x-` are custom: readers ignore them silently. Any other unknown key is ignored and preserved (`key-unknown`, WARN). A repeated key: the last wins and only its value is checked (`key-duplicate`, WARN). `null`, `true`, `false` and `key` are lists on the lines that define them: each occurrence adds a value.
- Keys are checked in the order they are written; the first FAIL counts.

## System lines

```
# keyword payload
# -- a comment
#
```

- A **system line** starts with `#` followed by a space, or is exactly `#`. A line that starts with `#` followed by any other character is not a system line: `#id,name` is a record.
- The keyword is the first token after `# `: `[a-z][a-z0-9-]*`. Anything else, other than `--`, is `keyword-malformed` (FAIL).
- `# --` starts a comment, a remark about the text of the file for whoever opens it; a remark about the data is a [note](#notes). `#` alone, or followed only by spaces, is an empty comment. Comments **MAY** appear anywhere after line 1. Readers ignore them.
- **Comments are kept.** A tool that rewrites a file **MUST** keep its comments and unknown lines. In a block a comment belongs to the line below it, in the data to the record above it: it moves with that line, and is dropped only with it.

| Keyword | Payload | Where |
| --- | --- | --- |
| `table` | key-value | starts a table |
| `column` | key-value | table block |
| `foreign-key`, `unique`, `index` | key-value | table block, see [Keys](#keys) |
| `meta-<key>` | text to end of line | file block or table block |
| `value` | a column, a value, then its label | table block, see [Value labels](#value-labels) |
| `note` | address, then text | file block, table block or data, see [Notes](#notes) |
| `sql-pre-data`, `sql-post-data`, `sql-dql` | dialect, then SQL | file block or table block, see [SQL](#sql) |
| `page` | key-value | data, see [Pages](#pages) |
| `header` | the header row, to end of line | data, after `page` |

Keywords starting with `x-` are custom: readers ignore them silently, in blocks and in data. Any other unknown keyword is ignored and preserved (`keyword-unknown`, WARN). Directives inside a block **MAY** appear in any order.

## Structure

```
first line        # texttables=1 …
file block        system lines describing the file
table             # table … line, table block, data
table …           more tables
```

- Empty lines in a block, that is before the first record of the file or of a table, are skipped. Anywhere else an empty line is a record.
- `# table` starts a table. The system lines after it, up to its data, are its **table block**.
- **A file without `# table` lines** has one table, provided it has data: the file block is also the table block, and `column` lines in it describe that table. To give that table a `name`, `rows`, `header=0`, a `primary-key` or a dialect of its own, write a `# table` line.
- In a file with `# table` lines, a `column`, `value`, `foreign-key`, `unique` or `index` line before the first of them is `column-in-file-block` (FAIL), and a record before the first of them is `data-in-file-block` (FAIL).
- `meta-*` in the file block describe the file; in a table block, that table. A table inherits nothing from the file block.

## Data

- The first line after a block that is not a system line starts the table's **data**; with `header=0` a [`page`](#pages) line does too. The data ends at the next `# table` line or at the end of the file.
- **One record per line.** Every line of the data is a system line or a record. A value never contains a raw line break; a column that needs one writes it escaped ([Escapes](#escapes)).
- Fields follow [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180) with the table's `delim` and `quote`, within the line:
  - A field that starts with the quote character is quoted. It **MAY** contain the delimiter and the quote character doubled. It ends at a quote followed by the delimiter or the end of the line; anything else after the closing quote, or no closing quote on the line, is `quote-malformed` (FAIL).
  - A quote character inside an unquoted field is an ordinary character.
  - With `quote=none` nothing is quoted: a field cannot contain the delimiter.
- In the data, `# table` starts the next table; comments, `x-` lines, [notes](#notes), and [`page` and `header`](#pages) lines are not records and are skipped. Any other system line is `directive-after-data` (FAIL), whatever its payload: directives belong in blocks.
- **Header.** With `header=1` (the default) the first record is the header row: it names the columns. With `header=0` there is none.
- Every record has as many fields as the header row (with `header=0`, as the first record); otherwise `record-arity-mismatch` (FAIL).
- An empty line in the data is a record with one empty field. Which fields are null: [Null](#null).

### Null

```
# texttables=1 null=NULL
# column name=filed type=date null=9999-12-31
# column name=country type=string null="  " null=XX
```

- `null=` names a **null marker**: a field equal to it after unquoting is null. The comparison is exact and case-sensitive. Quoting makes any text a marker, spaces and the empty text included: `null="  "`, `null=""`. The key may repeat, one marker each.
- Markers on the first line apply to every table; a table with `null=` of its own uses those instead. A column's `null=` adds markers for that column only: `0` can mean "no reference" in an id column and be a real zero in a count.
- **An empty field**, quoted or not, depends on the column:

| Column | An empty field is |
| --- | --- |
| `string`, `binary`, and a column without a type or without a `column` line | an empty value; null if the empty text is a null marker (`null=""`) |
| `boolean` with an empty token, such as `false=""` | that token |
| any other type, arrays included | null: there is no empty number or date |

- A boolean column's tokens are never null ([Booleans](#booleans)).
- Quotes mean nothing here: many tools drop or add them when they save a CSV.

### Writers

- **Nulls.** A writer leaves the field empty. In a `string`, `binary` or untyped column that needs `null=""`, on the column, the table or the first line. A column that has both nulls and empty values gets a marker that is none of its values, by convention `null=\N`.
- A writer **MUST** quote an only field that is empty: `""`. An empty line is skipped before the first record, and by many CSV tools anywhere.
- A writer **MUST** quote a first field that starts with `#`, or with spaces or tabs followed by `#`. Otherwise CSV tools drop the record as a comment, and a record that starts with `# ` reads as a system line.
- A writer **SHOULD** quote every field that contains `#`. Several CSV tools take `#` anywhere outside quotes as the start of a comment and cut the rest of the record: `1;Order #5` becomes `1;Order `.
- A writer **MUST NOT** write a line break inside a value: it escapes it in a column with `escape=backslash`, or refuses the value.
- In a single-table file a writer **SHOULD** put every system line above the data, so that tools that can only skip the first N lines read the file. [Pages](#pages) and notes between the records give that up.
- With `quote=none` values that need quoting cannot be written; a writer refuses them.

### Compatibility (informative)

With `#` as the comment marker and the table's delimiter (`;` for native data), pandas (C engine), polars, DuckDB, R `read.csv`, readr, data.table, Spark, Go `encoding/csv`, Rust `csv` and Apache Commons CSV read a single-table file written by these rules.

- Pass the delimiter: most tools assume a comma.
- Pass the marker explicitly: comment skipping is off by default, and DuckDB's auto-detection is not reliable.
- pandas with `engine="python"` cuts at `#` even inside quotes. pandas switches to that engine on its own for `sep=None` and multi-character separators.
- Miller drops a record whose first value starts with `#`, even when it is quoted.
- Python `csv`, pyarrow, PostgreSQL `COPY`, SQLite `.import`, Excel and LibreOffice have no comment option: skip the system lines by count. That does not work for a file with pages or notes between the records.

## Pages

```
# texttables=1
# table name=orders rows=250
id;placed;amount
# page table=orders rows=0-99
1001;2026-10-30;500.00
…
# page table=orders rows=100-199
# header id;placed;amount
1101;2026-11-02;75.00
…
# page table=orders rows=200-249
# header id;placed;amount
…
```

- Pages tell a reader that sees a table in parts — a model reading a window, a chunk in retrieval — where it is. A **page** is the records from a `# page` line to the next `page` or `table` line, or to the end of the file.
- `rows=<first>-<last>`: the zero-based indexes of the page's first and last record, both included; `rows=100-199` is 100 records. Both are non-negative integers and `<first>` ≤ `<last>` (`value-invalid`, FAIL).
- `table=`: the table's `name`, or its zero-based position when it has none. It **SHOULD** be written in a file with several tables.
- `# header` **MAY** follow a `# page` line. Its payload, to the end of the line, is the header row written again in the table's dialect, so that a page read alone has its column names. Only with `header=1`.
- `page` and `header` lines stand in the data. With `header=1` the first `# page` comes after the header row; with `header=0` it may stand right before the first record, and starts the data. Records before the first `# page` are on no page.
- **Pages change nothing.** A reader skips `page` and `header` lines; the table reads the same with or without them.
- **Pages are claims**, written by tools. These are `page-mismatch` (WARN, FAIL in a validator): a range that does not match the page's records; a missing `rows=`; a `table=` that names another table; a `# header` that differs from the header row, or does not follow a `# page` line, or is in a table with `header=0`; a `page` or `header` line in a block. A `# page` line is reported once, however many things are wrong with it. A tool that adds, removes or reorders records renumbers the pages or drops them.
- A file with pages is for readers that know Text Tables or skip `#` lines anywhere ([Compatibility](#compatibility-informative)). A `reference=` file has no pages.

## Tables

```
# table name=orders rows=1200
```

| Key | Default | Meaning |
| --- | --- | --- |
| `name` | — | Table name: `[A-Za-z_][A-Za-z0-9_]*` (`table-name-invalid`, FAIL), unique in the file (`table-name-duplicate`, FAIL). A table without a name is addressed by its zero-based position. |
| `schema` | — | The database schema the table is in, under its name there: `schema=shop`, `schema="H R"`. Any text but an empty one (`value-invalid`, FAIL). Not part of the name: keys, notes and pages refer to the table by `name`. |
| `sql-name` | — | The table's name in a database, when it is not its `name`: see [Database names](#database-names) |
| `description` | — | What the table holds, free text; the table's comment in a database |
| `rows` | — | Number of data records, not counting the header row: a non-negative integer |
| `header` | `1` | `1`: the data starts with a header row; `0`: it does not. Anything else is `value-invalid` (FAIL). |
| `primary-key` | — | Columns whose values identify a record, comma-separated: see [Keys](#keys) |
| `reference` | — | A CSV file that holds the table's data: see [External data](#external-data) |
| `encoding` | `utf-8` | Encoding of the `reference=` file |
| `delim`, `quote`, `null` | the first line's, else [by where the data is](#native-and-described-data) | The table's own dialect |

A table reads its data with its own `delim`, `quote` and `null`, or else the first line's, or else the [defaults for its kind of data](#native-and-described-data). A table with `null=` of its own does not use the first line's markers. One file can so describe a comma-separated and a semicolon-separated export.

A first-line key (`texttables`, `tables`) on a `# table` line is `key-misplaced` (WARN, ignored).

**Counts are claims.** `rows=` and the first line's `tables=` are optional. They let a reader know the size of the data before reading it, and notice a truncated file. When present they **MUST** be true:

- a different number of records is `rows-mismatch`; a different number of tables is `tables-mismatch`;
- both are WARN on read and FAIL in a validator ([Conformance](#conformance));
- a tool that adds or removes records updates `rows=` or drops it;
- for a `reference=` table they are checked when its file is read.

## External data

```
# texttables=1
# table name=orders reference=orders.csv delim=comma rows=48213 primary-key=id
# column name=id type=long
# column name=amount type=decimal unit=USD
# table name=clients reference="exports/clients 2026.csv" delim=semicolon encoding=windows-1251 null=NULL
# column name=id type=long
```

- `reference=` on a `# table` line names a CSV file that holds the table's data. The table has no data in this file: a record in its block is `data-in-reference-table` (FAIL).
- The path is relative to the directory of the `.txtab` file, with `/` between segments; a path with spaces is quoted. It **MUST NOT** start with `/` or with a scheme (`http:`, `C:`), contain `\`, or leave that directory through `..` (`reference-escapes-dir`, FAIL). `.` and `..` are resolved in the text of the path before the file is opened: `a/../b.csv` is `b.csv`, whether or not `a` exists.
- The file is plain CSV by RFC 4180, read with the table's `delim`, `quote`, `null` and `header`. Unlike inline data, a quoted field **MAY** contain line breaks, kept as written: LF stays LF, CRLF stays CRLF. The file has no system lines: a line that starts with `#` is a record. `rows=` counts its records.
- `encoding=` names the file's encoding by a label of the [WHATWG Encoding Standard](https://encoding.spec.whatwg.org/#names-and-labels): `utf-8` (the default), `windows-1251`, `utf-16le` … A reader **MUST** support `utf-8` and **MAY** support others. An unknown label, or one the reader does not support, is `encoding-unsupported` (WARN): the table has no data. A byte order mark is checked first: it wins over `encoding=` and is stripped. On a table without `reference=`, `encoding=` is `key-misplaced` (WARN, ignored).
- A file that cannot be read — missing, not a regular file, or a reader without file access — is `reference-not-found` (WARN): the table keeps its description and has no data; its counts and header binding are not checked.
- Tools **MUST NOT** change a referenced file as a side effect of working with the `.txtab` file.
- A tool opening `sales.csv` **MAY** look for `sales.txtab` next to it and use the table whose `reference=` names `sales.csv`.

## Columns

```
# column name=amount type=decimal unit=USD description="Order total, VAT included"
```

`column` lines are optional, and may describe only some columns. Each described column has one `column` line; two lines for the same column, by `name` or, with `header=0`, by `name` or `index`: the last wins (`column-duplicate`, WARN).

| Attribute | Meaning |
| --- | --- |
| `name` | Identifier: `[A-Za-z_][A-Za-z0-9_]*` (`column-name-invalid`, FAIL). **MUST** with `header=1` (`column-missing-name`, FAIL). |
| `title` | The header cell's text when it is not a valid `name`: `title="Сумма, руб."` |
| `description` | What the column means, free text. A tool that creates a table in a database writes it as the column's comment there. |
| `type` | One of the [types](#types), with its size where it has one: `decimal(12,2)`. **SHOULD** be set. Any other value is `type-unknown` (WARN): the column has no type. |
| `unsigned` | `1`: no negative values, see [Types](#types) |
| `required`, `unique`, `enum` | What the values may be, see [Constraints](#constraints) |
| `default`, `default-by`, `identity` | What a database puts in, see [Defaults](#defaults) |
| `sql-type-<dialect>` | The type in one database, see [Database types](#database-types) |
| `sql-name` | The column's name in a database, when it is not its `name`: see [Database names](#database-names) |
| `unit` | Unit of measurement or currency, see [Units](#units) |
| `index` | Zero-based position, a non-negative integer. **MUST** with `header=0` (`column-missing-index`, FAIL); ignored with `header=1`. |
| `null` | Null markers of this column, in addition to the table's or the first line's: see [Null](#null) |
| `true`, `false` | Boolean tokens: see [Booleans](#booleans) |
| `codelist` | The code system the values come from, by its usual short name with `-` for spaces, or a URL: `ISO-3166-1-alpha-2`, `ISO-639-1`, `NACE-2`, `WIPO-ST.3`. Descriptive: values are not checked. |
| `references` | A one-column foreign key: `references=customers` or `references=customers.id`, see [Keys](#keys) |
| `escape` | `backslash`: values are written with escapes, see [Escapes](#escapes) |

- **Binding with `header=1`:** a column binds to the header cell equal to its `title`, or to its `name` when it has no `title`. The order of `column` lines matters only when several match one cell. The comparison is exact, after unquoting. If several cells match, the first wins. If several columns match one cell, the first of them binds to it and the others to nothing (`column-duplicate`, WARN). A column that matches no cell is reported (`column-title-header-mismatch` or `column-name-header-mismatch`, WARN).
- **Binding with `header=0`:** by `index`. An `index` beyond the record width is `column-count-mismatch` (WARN).
- A table without a first record has nothing to bind to, and none of these is reported.
- Attributes starting with `x-` are custom and ignored silently. Any other unknown attribute is ignored and preserved (`column-unknown-attribute`, WARN).

### Types

| `type` | Values, as written in the file |
| --- | --- |
| `string`, `string(n)` | Any text; at most `n` characters (Unicode code points) |
| `byte` | Integer, 8-bit signed: `-12` |
| `short` | Integer, 16-bit signed |
| `int` | Integer, 32-bit signed |
| `long` | Integer, 64-bit signed |
| `decimal`, `decimal(p,s)` | Exact decimal, `.` as the separator, no grouping: `-1234.50`; at most `p` digits in all, `s` of them after the point |
| `float` | 32-bit IEEE 754: `1.5`, `-2.5e-3`, `NaN`, `Infinity`, `-Infinity` |
| `double` | 64-bit IEEE 754 |
| `boolean` | `true`, `false`, `1`, `0`, or the column's own tokens ([Booleans](#booleans)) |
| `date` | ISO 8601: `2026-11-01` |
| `time`, `time(f)` | ISO 8601, without an offset: `14:30:00`; at most `f` digits of a second |
| `datetime`, `datetime(f)` | ISO 8601, without an offset: `2026-11-01T14:30:00`. What a clock on the wall shows. |
| `datetimetz`, `datetimetz(f)` | ISO 8601, always with an offset: `2026-11-01T14:30:00Z`, `2026-11-01T16:30:00+02:00`. A moment, the same everywhere. |
| `uuid` | `0f8fad5b-d9cb-469f-a165-70867728950e` |
| `json` | A JSON text: `{"a": [1, null]}` |
| `binary`, `binary(n)` | Base64 with padding; at most `n` bytes |

- **Sizes** stand in parentheses, without spaces, and may be left out: `decimal` has any precision. `n` and `p` are at least 1, `s` is not above `p`, `f` is at most 9. `decimal(12)` is `decimal(12,0)`.
- **`unsigned=1`** on `byte`, `short`, `int` and `long` doubles the range upwards: an unsigned `byte` is 0 to 255. Other types ignore it.
- **`[]`** after a type makes it an array, written as a JSON array: `type=long[]` has `[1,2,null]`, `type=string(20)[]` has `["new","urgent"]`. Numbers, `true` and `false` stand as they are, everything else is a string, `NaN` and `Infinity` too; elements of `json[]` are any JSON values.
- Seconds may be left out: `14:30`. Leading zeros, and zeros at the end of a fraction, do not count towards a size.
- A reader returns values as written and does not check them. **A validator does:** a value that is not null and does not fit the type, its size included, is `type-mismatch`, once per column. So is `2026-02-30`.

Dates and numbers in other notations — `31.12.2026`, `1 234,56` — are described by the `formats` extension, or typed `string`.

### Constraints

```
# column name=status type=string(20) required=1 enum="new|in progress|done"
```

| Attribute | Value | Meaning |
| --- | --- | --- |
| `required` | `1`, `0` | `1`: no value is null |
| `unique` | `1`, `0` | `1`: no two values are equal. Nulls are not compared. For several columns together: [`# unique`](#keys) |
| `enum` | values separated by `\|` | The only values allowed. A value that contains `\|` cannot be listed. In an array it limits the elements. |

- A null breaks only `required=1`. An empty value is not null.
- Values are compared as text, exactly, after unquoting and unescaping.
- A reader never rejects a file or changes a value because of them. A validator reports `constraint-violation`, once per column and attribute.
- The columns of a `primary-key` are not null and unique together without `required` and `unique`.
- More constraints, such as bounds and patterns: the [constraints](extensions/constraints.md) extension.

### Value labels

```
# column name=status type=byte enum=1|2|9
# value col=status 1 New
# value col=status 2 In progress
# value col=status 9 Closed, see the note on refunds
```

- `# value col=<name>`, a value, then what it means, to the end of the line, as written. `col` is the `name` of a `column` line of the table. A value with spaces, or an empty one, is quoted as in [key-value tokens](#key-value-tokens): `# value col=status "in progress" Being packed`.
- The value is compared as text with the field after unquoting, before escapes and [nulls](#null): a null marker can have a label too, such as `99 Refused to answer`.
- Labels explain; they do not limit the values (that is `enum`) and never replace them.
- A line without `col=`, a value or a label is `label-malformed` (WARN, FAIL in a validator) and is ignored. A `col` that names no `column` line is `columns-unresolved`. The same value again: the last wins (`key-duplicate`, WARN).

### Defaults

```
# column name=id type=long identity=1
# column name=status type=string default=new
# column name=placed type=datetimetz default-by=now
```

What a database puts into a **new** record when no value is given. They describe the table, not the data: a reader **MUST NOT** put a default in place of a null.

| Attribute | Meaning |
| --- | --- |
| `default` | A value, written like the values of the column. It is never null: `default=""` is the empty text. A validator checks it like a value (`type-mismatch`). |
| `default-by` | A value computed at insertion: `now`, the moment; `today`, its date; `uuid`, a random UUID. Any other is `default-by-unknown` (WARN), and the column has no default. |
| `identity` | `1`: the database numbers new records. A database restored from the file goes on after the largest value. |

A column has at most one of the three (`value-invalid`, FAIL). Other expressions belong in [SQL](#sql).

### Database types

```
# column name=address type=string sql-type-postgres=inet sql-type-mysql-8-4=varchar(45)
```

`sql-type-<dialect>=` is the column's type in one database, for types that have no exact counterpart here. The key ends with a [dialect](#sql), with or without a version; one that ends with anything else, like `sql-type-mysql-8.4`, is an unknown attribute. A tool that creates a table for that dialect uses it instead of `type`; everyone else uses `type`, which describes the values as written in the file and is still needed. Of several keys for one [target](#sql) the one counts whose version has the most parts in common with it, then the one with the shortest version, then the last. An unknown dialect is `sql-dialect-unknown` (WARN); an empty value, or one of spaces only, is `value-invalid` (FAIL). It is SQL from the file: what [SQL](#sql) says about running it applies.

### Database names

```
# table name=order_items schema=shop sql-name="order items"
# column name=unit_price title="Price, USD" sql-name="Unit Price" type=decimal(12,2)
```

`sql-name=`, on a `table` or a `column` line, is the name in a database, for names that are no identifiers and for tables of different schemas that are called the same: `name=archive_orders schema=archive sql-name=orders`. Any text but an empty one (`value-invalid`, FAIL), the same for every dialect. A tool that creates a table uses it instead of `name`; a tool that describes a table of a database writes it when the two differ. Everything in the file refers to the table or the column by `name`. A `title` is for people and the header row, never a name in a database.

### Booleans

```
# column name=granted type=boolean true=Y false=N
# column name=deleted type=boolean true=X false=""
```

- A `boolean` column's values are `true`, `false`, `1` and `0`, unless it lists its own: `true=` replaces the true tokens, `false=` the false ones. Both are lists: `true=Y true=y`.
- A token of the column, its own or a default one, is never null, even an empty one or a null marker: with `false=""` an empty field is false.
- A token in both lists, defaults included, is `value-invalid` (FAIL): `true=0` needs a `false=` of its own. On a column of another type, `true=` and `false=` are ignored.

### Escapes

```
# column name=note type=string escape=backslash
```

- In a column with `escape=backslash`, `\n`, `\r`, `\t` and `\\` in a value stand for a line feed, a carriage return, a tab and a backslash. A reader decodes them after unquoting. Any other backslash stays as written.
- Null markers and boolean tokens are compared with the value before decoding: with `null=\N`, `\N` is null and `\\N` is the text `\N`.
- Without `escape=`, a backslash is an ordinary character. Any other value of `escape` is `value-invalid` (FAIL).
- `escape=` also describes an external file that writes line breaks as `\n`.

### Units

| Form | Meaning |
| --- | --- |
| `unit=kg`, `unit=ms`, `unit=%` | Unit of measurement |
| `unit=USD` | Money: an ISO 4217 code, three uppercase letters, case-sensitive |
| `unit=EUR/kg` | Per unit |
| `unit=@cur` | Per row: the unit is the value of column `cur` in the same row. `cur` **MUST** be a declared column (`unit-unknown-column`, FAIL). |

Values are never converted. Consumers **MUST NOT** add up money in different currencies; with `unit=@<column>` they group by that column first.

## Keys

```
# table name=orders primary-key=id
# column name=id type=long
# column name=client_id type=long
# column name=number type=string(20)
# foreign-key columns=client_id references=clients on-delete=cascade on-update=cascade
# unique columns=client_id,number
# index columns=number
```

Several columns together, and tables in files of their own:

```
# table name=orders reference=orders.csv delim=comma primary-key=id
# column name=id type=long
# table name=order_lines reference=order_lines.csv delim=comma primary-key=order_id,line
# column name=order_id type=long references=orders
# column name=line type=int
# table name=shipments reference=shipments.csv delim=comma
# column name=order_id type=long
# column name=line type=int
# foreign-key columns=order_id,line references=order_lines
```

- `primary-key=` on a `# table` line lists the columns, comma-separated, whose values together identify a record: no two records have the same values in them, and none of them is null.
- `# foreign-key columns=<columns> references=<table>` in a table block: the values of these columns, together, are the primary key of a record of `<table>`. With `references=<table>.<columns>` they refer to those columns of `<table>` instead, as many and in the same order.
- `references=` on a column is a one-column foreign key: `references=orders`, or `references=orders.id`.
- `on-delete=` on a `foreign-key` line says what happens to a record when the one it refers to is deleted: `no-action` (the default), `restrict`, `cascade`, `set-null` or `set-default`. `on-update=`, with the same values, says what happens when the key it refers to changes.
- `# unique columns=<columns>`: no two records have the same values in these columns, together. A record with a null in one of them is not compared. A validator reports `constraint-violation`, once per line.
- `# index columns=<columns>`: a database keeps an index on these columns, in this order. It says nothing about the data.
- A record with a null in a foreign key's columns refers to nothing.
- Names are resolved after the whole file is read. The target is the table with that `name`, anywhere in the file; columns are declared columns of their table. A key whose names do not resolve, or whose lists differ in length, is `primary-key-unresolved` or `references-unresolved` (WARN, FAIL in a validator) and is ignored. So is a `foreign-key` line without `columns=` or `references=`. A `unique` or `index` line whose columns do not resolve, or without `columns=`, is `columns-unresolved` (WARN, FAIL in a validator) and is ignored.
- **Checks.** A validator checks primary keys: two records with the same values in them, or a null in them, is `primary-key-violation`. Values are compared as text. A key with a column that is bound to nothing is not checked. Readers do not check them: it takes the whole table in memory. Foreign keys are not checked: a sample or a slice of a database legitimately refers to records outside it.

## Notes

```
# texttables=1
# note November snapshot; refunds are processed separately
# table name=orders primary-key=id
# column name=id type=long
# note col=status key=1002 author=ann Awaiting payment confirmation
id;status;amount
1001;completed;500.00
1002;pending;99.00
1003;cancelled;5.00
# note Cancelled by phone
```

A **note** is a comment that belongs to something: a cell, a record, a column, a table or the file. A person writes it as plain text, without quotes; a program knows what it is about.

- `# note`, then an optional address in `key=value` tokens, then the text to the end of the line, as written.
- The text starts at the first token that is not one of the keys below or an `x-` key with a complete value. To start a text with something that looks like one, put `--` before it: `# note -- row=5 is wrong`. A note is never malformed.

| Key | Meaning |
| --- | --- |
| `col` | A column: the `name` of a `column` line, or else the text of a header cell; with `header=0`, a name or a zero-based position |
| `row` | A record, by its zero-based index |
| `key` | A record, by the value of its [primary key](#keys); for a key of several columns, one `key=` for each, in order |
| `author` | Who wrote it |
| `created` | When (ISO 8601) |

| Where | Without `row` and `key`, it is about |
| --- | --- |
| data, after a record | the record right above it, or with `col` that cell |
| table block, or data before the first record | the table, or with `col` that column |
| file block | the file; in a file without `# table` lines, with `col` that column |

- With `row` or `key`, a note is about that record of its table, wherever it stands. `key` survives sorting and filtering, `row` does not: a writer **SHOULD** use `key` when the table has a primary key.
- `key` is compared as text. If several records match, the first one counts.
- An address that names nothing is `note-unresolved` (WARN): a `col` or `row` that does not exist, a `key` without a match or without a primary key, `row` together with `key`, an address in the file block of a file with `# table` lines. The note is kept. It is not checked when the table's `reference=` file was not read.
- Several notes **MAY** have the same address; their order is kept. Notes that follow one another with the same address, `author` and `created` are paragraphs of one text, and **SHOULD** be shown so.
- **Notes change nothing.** They are not values, and the table reads the same without them. But unlike a comment, a note is kept: a tool that rewrites the file **MUST** keep it, move a note between the records along with its record, correct `row=`, and drop a note only with what it is about.

## SQL

```
# texttables=1
# table name=orders primary-key=id
# column name=id type=long
# column name=amount type=decimal unit=USD
# sql-pre-data postgres CREATE TABLE orders (id bigint PRIMARY KEY, amount numeric(12,2))
# sql-post-data postgres CREATE INDEX orders_amount ON orders (amount)
# sql-dql postgres SELECT id, amount FROM shop.orders WHERE placed >= '2026-11-01'
id;amount
1;500.00
```

SQL next to the data it belongs to: how to create the table, and the query the data came from. The `column` lines are enough to [create a table](ddl.md) in most databases; SQL lines are for what they do not say.

| Keyword | What it holds |
| --- | --- |
| `sql-pre-data` | What runs before the data is loaded: `CREATE TABLE`, schemas, types |
| `sql-post-data` | What runs after: indexes, foreign keys, constraints |
| `sql-dql` | Queries, for reference: where the data came from, examples of use. Never part of loading. |

- The payload is a dialect, a space, and one statement to the end of the line, as written: no quoting, no escapes.
- The dialect is a lowercase name, with a version if it matters: `postgres`, `postgres-17`, `mysql-8-4`. The parts of a version are digits and lowercase letters, each starts with a digit, and hyphens separate them, not dots. A name that is not in the table below is `sql-dialect-unknown` (WARN); the line is kept and usable.
- A longer script stays in a file: `# sql-pre-data postgres reference=schema.sql`. The path follows the rules of [`reference=`](#external-data) on a table (`reference-escapes-dir`, FAIL). The script is UTF-8 and may hold several statements. A reader does not open it.
- A line without a dialect or without a statement, or with something after `reference=`, is `sql-malformed` (WARN, FAIL in a validator) and is ignored.
- SQL in a table block belongs to the table, in the file block to the file. For one dialect the order is: every `sql-pre-data` line of the file from top to bottom, the data, every `sql-post-data` line from top to bottom.
- A line is for a target when the dialects are the same and one version begins with all parts of the other, or one is not given: `postgres-17` is for `postgres`, `postgres-17` and `postgres-17-1`, but not for `postgres-16` or `postgres-1`.
- **A reader never runs SQL**, and a tool **MUST NOT** run it unless the user asks: the file may come from anyone.

| Dialect | Database |
| --- | --- |
| `ansi` | Standard SQL |
| `postgres` | PostgreSQL |
| `mysql` | MySQL |
| `mariadb` | MariaDB |
| `sqlite` | SQLite |
| `duckdb` | DuckDB |
| `mssql` | Microsoft SQL Server |
| `oracle` | Oracle Database |
| `db2` | IBM Db2 |
| `clickhouse` | ClickHouse |
| `snowflake` | Snowflake |
| `bigquery` | Google BigQuery |
| `databricks` | Databricks SQL |

## Metadata

```
# meta-source sales_db.orders
# meta-as-of 2026-11-01
```

- `meta-<key>`: the key is kebab-case; the payload is raw text to the end of the line, without quoting or escapes. Leading and trailing spaces and tabs are not part of it. An empty payload makes a flag.
- A key is unique per block; on a repeat the last wins (`meta-duplicate`, WARN). Any key **MAY** be used.

| Keyword | Meaning |
| --- | --- |
| `meta-source` | Where the data comes from: system, table, export |
| `meta-comment` | What the dataset is |
| `meta-grain` | What one row is: `one row per order per day` |
| `meta-as-of` | The moment the data reflects (ISO 8601) |
| `meta-exported`, `meta-created` | When the data was exported, when the file was written (ISO 8601) |
| `meta-author`, `meta-license`, `meta-tool`, `meta-tags` | Author, license identifier, writing tool, comma-separated tags |

## Vocabulary

[core.json](core.json) is this page as data: every keyword, key, default, value pattern, type and code, and the reading and writing procedures as ordered steps. It is enough to write a reader from, without this page, and a program can load it instead of repeating the tables in code. The two say the same; a difference is a bug, and until it is fixed this page wins. Its own structure is described by a JSON Schema, [core.schema.json](core.schema.json). A `.txtab` file never refers to either.

## Extensions

An extension adds keywords, keys or column attributes. A core reader ignores them with the warnings above and reads everything else exactly as it would without them. A file does not declare its extensions: its lines show what it uses.

- An extension **MUST NOT** change how data is read, or what a core line means.
- **An extension never rejects a file.** Its codes are WARN, or are reported only by a validator that knows the extension. The one exception is an [archive](extensions/archive.md) that cannot be opened: there is no file in it to read. Whatever is wrong with an extension's line or key, the reader ignores that line or key and goes on. So a file is readable or not whatever extensions the reader knows.
- A reader that knows an extension does not report its keywords and keys as unknown.

The [extensions](extensions/README.md) of Text Tables 1 are [constraints](extensions/constraints.md), [formats](extensions/formats.md), [analytics](extensions/analytics.md), [sizes](extensions/sizes.md), [links](extensions/links.md) and [archives](extensions/archive.md). [extensions.json](extensions.json) has them as data, like [core.json](#vocabulary).

The archive extension can keep a table's data where a core reader cannot read it ([`storage=columns`](extensions/archive.md#tables-stored-by-column): a directory of column files). For a core reader such a table is `reference-not-found`: a description without data.

## Conformance

- A **reader** implements this page. It **MUST** reject a file on a FAIL and **MUST NOT** reject it on a WARN.
- A **writer** produces files a reader accepts without FAIL, and **SHOULD** produce them without warnings.
- A **validator** (`txtab verify`) is a reader that also fails on the warnings marked → FAIL below, and checks what readers do not (severity —).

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
| `reference-escapes-dir`, `data-in-reference-table` | FAIL | |
| `rows-mismatch`, `tables-mismatch` | WARN | → FAIL |
| `primary-key-unresolved`, `references-unresolved`, `columns-unresolved` | WARN | → FAIL |
| `delim-missing`, `page-mismatch` | WARN | → FAIL |
| `sql-malformed`, `label-malformed` | WARN | → FAIL |
| `primary-key-violation`, `constraint-violation`, `type-mismatch` | — | FAIL |
| `reference-not-found`, `encoding-unsupported` | WARN | |
| `version-unknown` | WARN | |
| `key-unknown`, `key-duplicate`, `key-misplaced` | WARN | |
| `keyword-unknown`, `meta-duplicate` | WARN | |
| `note-unresolved`, `sql-dialect-unknown` | WARN | |
| `column-unknown-attribute`, `column-duplicate`, `type-unknown`, `default-by-unknown` | WARN | |
| `column-name-header-mismatch`, `column-title-header-mismatch`, `column-count-mismatch` | WARN | |
