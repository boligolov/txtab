# Text Tables 1: line syntax

What a reader needs to parse a file by hand. The normative source is [texttables.dev/spec/core](https://texttables.dev/spec/core/).

## Layout

```
# texttables=1 tables=2                    ← line 1: version, defaults for all tables (ASCII only)
# meta-source shop_db                      ← file block: about the file
# table name=orders rows=2 primary-key=id  ← a table starts
# column name=id type=long                 ← its block
# column name=amount type=decimal
# agg-sum ;250.00
id;amount                                  ← its data: header row, then records
1;100.00
# note Paid in cash                        ← about the record above
2;150.00
# table name=customers rows=1              ← the next table
id
7
```

- **System line**: `#`, a space, a keyword, a payload; or exactly `#`. `#id;name` is data. **Comment**: `# -- text`.
- **Without `# table` lines** the file has one table, and the file block describes it.
- The data of a table ends at the next `# table` line or at the end of the file. In it stand only records, comments, `note`, `page`, `header` and `x-` lines.
- **One record per line.** A quoted field may contain the delimiter and doubled quotes, never a line break. (In a `reference=` file it may.)
- An empty line before the first record is skipped; after it, it is a record with one empty field.
- Every record has as many fields as the header row.

## `key=value` payloads

Line 1, `table`, `column`, `foreign-key`, `unique`, `index`, `page`: tokens separated by spaces, split on the first `=`. A value with spaces is in double quotes, and `""` inside is `"`. Custom keys and keywords start with `x-`. `null`, `true`, `false` and `key` may repeat and make a list.

## Line 1 and `table`

| Key | Where | Meaning |
| --- | --- | --- |
| `texttables` | line 1, first | Version: `1` |
| `tables` | line 1 | Number of tables, a claim |
| `delim` | both | `comma` `tab` `semicolon` `pipe` or one character. Default: `semicolon` for data in the file, `comma` for a `reference=` file, where it has to be written |
| `quote` | both | `double` (default) `single` `none` or one character |
| `null` | both | Null marker, may repeat. Those of a table replace those of line 1 |
| `name`, `schema`, `description` | `table` | `name` is an identifier: `[A-Za-z_][A-Za-z0-9_]*`; `schema` is any text |
| `sql-name` | `table` | The name in a database when it is not `name`. In the file everything uses `name` |
| `rows` | `table` | Number of records without the header row, a claim |
| `header` | `table` | `1` (default) or `0`: no header row |
| `primary-key` | `table` | Columns, comma-separated |
| `reference`, `encoding` | `table` | The file with the data, relative to the `.txtab`, and its encoding (default `utf-8`) |
| `storage`, `section-size` | `table` | `columns`: `reference=dir/` has a file per column, see [archives.md](archives.md) |
| `columns`, `data-size` | `table` | Number of fields; approximate bytes of the data |

## Keywords

| Keyword | Payload | Meaning |
| --- | --- | --- |
| `table` | key=value | Starts a table |
| `column` | key=value | Describes a column |
| `value` | `col=<name> <value> <label>` | What a code means |
| `foreign-key` | `columns=a,b references=<table>[.<c>,<d>] on-delete=… on-update=…` | A foreign key |
| `unique`, `index` | `columns=a,b` | Unique together; an index in a database |
| `meta-<key>` | text | `source` `comment` `grain` `as-of` `exported` `created` `author` `license` `tool` `tags`, any other |
| `note` | `[col=] [row=] [key=] [author=] [created=]`, then text | A remark on the data |
| `sql-pre-data`, `sql-post-data` | `<dialect>[-<version>] <statement>`, or `<dialect> reference=<file.sql>` | SQL before and after loading the data |
| `sql-dql` | same | A query, for reference |
| `page`, `header` | `table= rows=<first>-<last>`; the header row again | Where a reader is in a long table. Change nothing |
| `agg-<name>` | a record in the table's dialect | Totals, one value per column |
| `link` | `col=` and `key=` or `row=`, then a URL | A URL for one cell |

## `column` attributes

| Attribute | Meaning |
| --- | --- |
| `name` | Identifier; the header cell, unless there is a `title` |
| `title` | The header cell's text when it is no identifier: `title="Сумма, руб."` |
| `index` | Zero-based position, with `header=0` |
| `type` | `string` `byte` `short` `int` `long` `decimal` `float` `double` `boolean` `date` `time` `datetime` `datetimetz` `uuid` `json` `binary`. Sizes: `string(20)`, `decimal(12,2)`, `datetime(3)`. Arrays: `long[]`, written as JSON |
| `unsigned` | `1`: a whole number without negative values |
| `description`, `unit`, `codelist` | Meaning; `kg`, `USD`, `EUR/kg`, `@column`; a code system such as `ISO-3166-1-alpha-2` |
| `required`, `unique`, `enum` | `1`; `1`; allowed values separated by `\|` |
| `null`, `true`, `false`, `escape` | Null markers in addition to the table's, boolean tokens, `escape=backslash` |
| `references` | `customers` or `customers.id` |
| `default`, `default-by`, `identity`, `sql-type-<dialect>`, `sql-name` | For creating a table: a value; `now` `today` `uuid`; `1`; the column's type in that database, `sql-type-postgres=inet`; the column's name in the database |
| `min` `max` `len-min` `len-max` `pattern` | Bounds, lengths, a regular expression for the whole value |
| `parse-as` `format` `decimal-mark` `group-mark` `separator` `example` | How to read values in another notation; the `type` stays `string` |
| `role`, `agg`, `order` | `id` `dimension` `measure` `time`; `sum` `avg` `min` `max` `none`; `asc` `desc` |
| `max-value-length`, `link` | Length of the longest value; URL template with `{$}` or `{column}` |

Dates and times are ISO 8601. `datetime` has no offset, `datetimetz` always has one. `binary` is Base64.

## SQL dialects

`ansi` `postgres` `mysql` `mariadb` `sqlite` `duckdb` `mssql` `oracle` `db2` `clickhouse` `snowflake` `bigquery` `databricks`, with a version if it matters, hyphens and no dots: `postgres-17`, `mysql-8-4`. A line is for a target when the dialects are the same and one version begins with the other (`postgres-17` for `postgres-17-1`), or one is not given. Of several `sql-type-` keys the closest version counts.
