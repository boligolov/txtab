# Text Tables

**Plain text tables that carry their own notes and SQL.**

A Text Tables file (`.txtab`) is a CSV with a few extra lines that start with `#`. They say what the rows alone can't: what a column means, what someone noticed about a record, which query the data came from.

```
# texttables=1
# meta-source shop database
# meta-grain one row per order
# table name=orders primary-key=id
# column name=id type=long
# column name=placed type=date
# column name=amount type=decimal unit=USD
# column name=customer type=string
# note col=amount Empty until the invoice is issued
# sql-dql postgres SELECT id, placed, amount, customer FROM orders WHERE placed >= '2026-10-30'
id;placed;amount;customer
1;2026-10-30;500.00;Smith, Ann
2;2026-10-31;550.50;Lee, Bo
# note Paid twice, refund pending
3;2026-11-01;;Doe, Jo
```

- **Plain text.** Open it in any editor, write it by hand, compare versions in git. There is nothing to install.
- **Comments that stay with the data.** `# note` is a remark in ordinary words. Put it under a record and it is about that record; give it an address and a program knows the exact cell.
- **SQL next to the rows.** The query behind the data, the `CREATE TABLE` that recreates it, the indexes to add afterwards, for each database you use.

Everything else is optional: column types and units, several tables in one file, descriptions of CSV files you can't change, totals, constraints, links, archives.

## It opens in the tools you have

Tools that can skip `#` lines read a file with one table as an ordinary CSV:

```python
pd.read_csv("orders.txtab", sep=";", comment="#")
```

The same goes for R, Polars, DuckDB and `grep`: see [Open it in your tools](guide/tools.md).

## Status

Draft. **Text Tables 1**, described here, in the [guide](guide/README.md) and in the [core specification](spec/core.md), is a smaller and simpler format than 0.1. The [playground](https://texttables.dev/playground/) reads it, and so do the libraries for [Python](https://github.com/boligolov/txtab-python), [Rust](https://github.com/boligolov/txtab-rust) (with the `txtab` command), [TypeScript](https://github.com/boligolov/txtab-typescript) and [Go](https://github.com/boligolov/txtab-golang), which are not released yet. The agent skill still reads and writes 0.1.

| | |
| --- | --- |
| File extension | `.txtab` |
| MIME type | `text/txtab` |

## Where things are

| Path | What |
| --- | --- |
| [guide/](guide/README.md) | Guide for people who work with tables |
| [spec/](spec/README.md) | Specification for people who build tools: the [core](spec/core.md) on one page and [as data](spec/core.json), the optional [extensions](spec/extensions/README.md), and the previous version, [0.1](spec/0.1/README.md) |
| [fixtures/](fixtures/README.md) | Test files with expected results: [core](fixtures/core/README.md), [extensions](fixtures/extensions/README.md), [SQL](fixtures/sql/README.md), [writing](fixtures/write/README.md), and the 0.1 corpus |
| [skills/txtab/](skills/txtab/SKILL.md) | Agent skill for reading and writing Text Tables (0.1) |
| [website/](website/README.md) | texttables.dev, with the playground |

## Prior work

Text Tables is a new take on [ExCSV](https://github.com/boligolov/excsv) 0.6 (Extended Comma-Separated Values), which is now closed and read-only. It is a new product, not a version of ExCSV: parsers do not read ExCSV files. The guide lists [where the other ideas come from](guide/prior-art.md).

## License

[CC0 1.0](LICENSE.md)
