# Text Tables

**Plain text tables that describe themselves.**

Text Tables (`.txtab`) is a text format for tables: ordinary CSV/TSV rows plus system lines that carry what the rows alone can't — column types and units, what a row means, summary statistics, SQL to recreate the table, and notes. One file can hold one table or several. A single-table file stays readable by any CSV/TSV tool that skips comment lines.

```
# texttables=0.1 delim=comma
# meta-source crm export
# table name=orders rows=2
# column name=id type=long role=id
# column name=amount type=decimal unit=USD role=measure agg=sum
# agg-sum ,1050.50
id,amount
1,500.00
2,550.50
```

- The first line names the format and holds the global settings (delimiter, quote, null marker, encoding); everything before its first space (`#` here) is the file's system prefix.
- A table can override any global setting on its own `table` line; what it doesn't set comes from the first line.
- Every system line is `<prefix> <keyword> <payload>`; comments are `<prefix> -- text`.
- Each table starts with `table` and declares its own row count; data can live inline, in an external CSV/TSV file, or column by column inside a `.txtab.zip` archive.

| | |
| --- | --- |
| Status | Draft 0.1 |
| Extensions | `.txtab`, `.txtab.zip` |
| MIME types | `text/txtab`, `application/txtab+zip` |
| CLI | `txtab` |

## Where things are

| Path | What |
| --- | --- |
| [guide/](guide/README.md) | Guide for people who work with tables (draft) |
| [spec/](spec/README.md) | Normative specification for tool builders (draft) |
| [fixtures/](fixtures/README.md) | Shared test corpus: every implementation must pass it |
| [skills/txtab/](skills/txtab/SKILL.md) | Agent skill for reading and writing Text Tables |
| [website/](website/README.md) | texttables.dev, with the TypeScript parser behind the playground |

## Prior work

Text Tables is a new take on [ExCSV](https://github.com/boligolov/excsv) 0.6 (Extended Comma-Separated Values), which is now closed and read-only. It is a new product, not a version of ExCSV: parsers do not read ExCSV files. ExCSV in turn built on Astropy ECSV, InfluxDB Annotated CSV, MetaCSV, CSVW, CSVY and Frictionless Table Schema.

## License

[CC0 1.0](LICENSE.md)
