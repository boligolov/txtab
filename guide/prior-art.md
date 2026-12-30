# Prior art

Text Tables is a new take on [ExCSV](https://excsv.dev) 0.6, which in turn stood on the shoulders of earlier work showing that a CSV can carry its own metadata — inline or next to it — without ceasing to be CSV. This page lists the ideas we borrowed, the ones we left out on purpose, and the ones still missing.

✅ have · ◐ partly · ❌ not yet · 🚫 left out on purpose

## Metadata for CSV

| Source | Idea | Text Tables |
| --- | --- | --- |
| [Astropy ECSV](https://docs.astropy.org/en/stable/io/ascii/ecsv.html) | Versioned signature line, `#`-prefixed metadata, column types and units | ✅ first line, `column type/unit/format/description`, `meta-*` |
| | Metadata as YAML | 🚫 line-oriented `key=value` — easier to grep, diff and hand-write |
| | Masked and multidimensional columns, Python object serialization | 🚫 an interchange format, not an object serializer |
| [InfluxDB Annotated CSV](https://docs.influxdata.com/influxdb/v2/reference/syntax/annotated-csv/) | Annotation rows with one value per column | ✅ `agg-*` |
| | `#group` | ◐ `role=dimension` |
| | `#default` applied when reading | 🚫 `default=` is a DDL fact; which cells are null is said by `null=` |
| [MetaCSV](https://github.com/MetaCSV/MetaCSV) | Metadata in a sidecar file | ✅ `reference=` — and one file can describe many data files |
| | Locale-aware types (`boolean/vrai/faux`, decimal comma, currency symbols) | ✅ `true=`/`false=`, `parse-as=` with `format=` and `decimal-mark=`; currency in `unit=` |
| [CSVW](https://www.w3.org/TR/tabular-data-primer/) (W3C) | Detached JSON-LD schema: types, `required`, foreign keys | ✅ in our own vocabulary; `references=` for foreign keys |
| | `lang` per column | ❌ |
| | Discovery via HTTP `Link` headers | ❌ |
| [CSVY](https://github.com/leeper/csvy) | YAML front matter above the CSV | 🚫 not skippable by CSV tools |
| [Frictionless Table Schema / Data Package](https://datapackage.org/standard/table-schema/) | Constraints: `enum`, `min`/`max`, `pattern`, `unique` | ✅ |
| | `primaryKey`, `foreignKeys`, multi-resource packages | ✅ `primary-key=`, `references=`, several tables per file |
| [dbt `schema.yml`](https://docs.getdbt.com/reference/resource-properties/columns) | `not_null`, `unique`, `accepted_values`, `relationships` | ✅ same vocabulary — `required`, `unique`, `enum`, `references` |
| | Tests executed against a warehouse | 🚫 descriptive hints, no query engine |
| [Croissant](https://mlcommons.org/croissant/) (MLCommons) | ML dataset description: distributions, record sets, splits | ◐ `meta-license`; no splits — a different level, complementary |

## Several tables and other separators

| Source | Idea | Text Tables |
| --- | --- | --- |
| [CSV Next](https://github.com/csvspecs/csv-next) | Comments, types, groups | ✅ `--` comments and `column`; ◐ groups |
| [CSVX](https://github.com/mbr/csvx) | A strict CSV subset, naming rules | ◐ column and table name rules; no strict profile |
| [MTSV](https://datatracker.ietf.org/doc/html/draft-demosra-mtsv-01) (IETF draft) | Several named sheets in one file | ✅ `table`, with optional row counts and `tables=` |
| [Multiple-TSV](https://gist.github.com/rain-1/e6293ec0113c193ecc23d5529461d322) | Runs of tabs as one separator | ❌ |
| [PTT](https://www.manualslib.com/manual/2496483/Rohde-And-Schwarz-Rta4000.html?page=259) (Rohde & Schwarz) | Comments vs directives; several lists per file | ✅ `--` vs keywords, several tables; the prefix is always `#` |
| [workspace.sh `.table`](https://github.com/workspace-sh/table-file-format) | Typed columns, relations, packaging options | ✅ types, `references=`, `.txtab.zip` with row or column storage |
| [ASV](https://github.com/emdonahue/asv) / [USV](https://github.com/SixArm/usv) | Control characters / Unicode marks as separators | ◐ any one character as `delim=`; no group/file levels |
| [Perl Text::CSV](https://metacpan.org/pod/Text::CSV) | Arbitrary delimiter, quote and escape characters | ◐ `delim` and `quote`; `escape=backslash` for line breaks, by column |
| [Miller](https://github.com/johnkerl/miller/blob/main/docs/src/file-formats.md) | Conversion between CSV/TSV/ASV/USV | ◐ tools convert CSV/TSV |

## What Text Tables adds

- **Notes with an address**: plain text for people, and an exact cell, record or column for programs. They never touch the data.
- **SQL next to the rows**: the query behind the data, and `pg_dump`-style sections before and after loading, for several databases.
- **One file describing many** CSV files that stay as they are, each with its own delimiter and encoding.
- **Several tables per file**, with keys between them.
- **Money with a currency for each record.**
- **Totals written in the file**, about all of its records.

## Left out on purpose

- **Formulas and computed columns.** A file holds values; a computed value is written as an ordinary column.
- **A JSON form.** Text Tables is text.
- **Checksums** and byte offsets for parallel reads.
