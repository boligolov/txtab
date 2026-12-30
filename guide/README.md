# Text Tables — the guide

For anyone who works with tables: what you can put in a file, what it means, and how to open it. The guide describes Text Tables 1, a draft.

**The base.** Four pages cover what most files need.

| Page | What it is about |
| --- | --- |
| [Introduction](introduction.md) | The idea, and a file built up step by step |
| [Comments and notes](notes.md) | Remarks on a record, a cell, a column, a table |
| [SQL](sql.md) | The query, the `CREATE TABLE` and the indexes next to the data |
| [Open it in your tools](tools.md) | pandas, R, DuckDB, Polars, the command line, Excel |

**More about the file.**

| Page | What it is about |
| --- | --- |
| [File structure](file-structure.md) | The first line, blocks, records, pages |
| [Columns](columns.md) | Types, units and money, nulls |
| [Tables](tables.md) | Several tables, keys, CSV files you can't change |
| [Metadata](metadata.md) | Source, dates, what one row is |

**Extras.** Optional additions; a program that doesn't know them reads the file all the same.

| Page | What it is about |
| --- | --- |
| [Totals and roles](aggregates.md) | Sums and counts written in the file; what each column is for |
| [Allowed values and other notations](values.md) | Constraints, `31.12.2026` and `1 234,56`, sizes |
| [Links](links.md), [charts](charts.md), [archives](archive.md) | Still in the 0.1 syntax, to be rewritten |

There is also a [full example](example.md), and a page on [prior art](prior-art.md).

**Building a tool?** The exact rules are in the [specification](../spec/README.md); it wins where the two differ.
