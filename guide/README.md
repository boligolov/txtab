# Text Tables — the guide

For anyone who works with tables: what you can put in a file, what it means, and how to open it. The guide describes Text Tables 1, a draft.

## The basics

Start with the introduction; the rest you can read in any order.

| Page | What it is about |
| --- | --- |
| [Introduction](introduction.md) | The idea, and a file built up step by step |
| [Comments and notes](notes.md) | Remarks on a record, a cell, a column, a table |
| [Columns](columns.md) | Types, allowed values, codes, units and money, empty values |
| [Tables](tables.md) | Several tables, keys, CSV files you can't change |
| [SQL](sql.md) | The query, the `CREATE TABLE` and the indexes next to the data |
| [Metadata](metadata.md) | Source, dates, what one row is |
| [File structure](file-structure.md) | The first line, blocks, records, pages |
| [Open it in your tools](tools.md) | pandas, R, DuckDB, Polars, the command line, Excel |
| [Full example](example.md) | Two tables with most of the above |

## Extras

Optional additions; a program that doesn't know them reads the file all the same.

| Page | What it is about |
| --- | --- |
| [Totals and roles](aggregates.md) | Sums and counts written in the file; what each column is for |
| [Allowed values and other notations](values.md) | Bounds and patterns, `31.12.2026` and `1 234,56`, sizes |

## Not rewritten yet

These pages still describe version 0.1.

| Page | What it is about |
| --- | --- |
| [Links](links.md) | Values that open a web page |
| [Charts](charts.md) | A suggestion how to look at the data |
| [Archives](archive.md) | A file and its data in one zip |

## Background

[Prior art](prior-art.md): where the ideas come from.

**Building a tool?** The exact rules are in the [specification](../spec/README.md); it wins where the two differ.
