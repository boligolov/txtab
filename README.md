# Text Tables

**[txtab.dev](https://txtab.dev)** · [Guide](https://txtab.dev/guide/) · [Playground](https://txtab.dev/playground/) · [Specification](https://txtab.dev/spec/)

**A CSV that remembers what its columns mean.**

Someone sends you a CSV. Is `amount` in dollars or euros? Why is one of them empty? Which query made this file? The answers are in a chat somewhere, or in the head of the person who made it.

A Text Tables file (`.txtab`) keeps them next to the rows. It is a CSV with a few extra lines that start with `#`:

```
# texttables=1
# meta-source shop database
# meta-grain one row per order
# table name=orders primary-key=id
# column name=id type=long
# column name=placed type=date
# column name=amount type=decimal(12,2) unit=USD
# column name=customer type=string
# note col=amount Empty until the invoice is issued
# sql-dql postgres SELECT id, placed, amount, customer FROM orders WHERE placed >= '2026-10-30'
id;placed;amount;customer
1;2026-10-30;500.00;Smith, Ann
2;2026-10-31;550.50;Lee, Bo
# note Paid twice, refund pending
3;2026-11-01;;Doe, Jo
```

You have probably understood it already. People read it, and programs can check it.

## Try it in a minute

You don't have to install anything:

1. Open a CSV in a text editor.
2. Put `# texttables=1 delim=comma` above the first line. Without `delim=`, the delimiter is a semicolon.
3. Under a record, write what you know about it: `# note Paid twice, refund pending`.

That is a complete Text Tables file. Paste it into the [playground](https://txtab.dev/playground/) to see what a program makes of it. Types, units, keys and SQL are there when you need them, and [the guide](guide/README.md) takes you through them one by one.

## What it gives you

- **Plain text.** Open it in any editor, write it by hand, compare versions in git.
- **Notes that stay with the data.** A note under a record is about that record. A note can also name a column or a single cell.
- **SQL next to the rows.** Keep the query behind the data, or the `CREATE TABLE` that makes it a table again.
- **Checks.** A program can tell you that an amount has a letter in it, or that an id is there twice.
- **Backup and documentation.** The description is enough to [make the table again in a database, or a page about it](guide/backup.md).

## Your tools can already open it

Many tools can skip `#` lines. To them a file with one table is an ordinary CSV:

```python
pd.read_csv("orders.txtab", sep=";", comment="#")
```

It works in R, Polars and DuckDB too. [Open it in your tools](guide/tools.md) has the details, and what to do about Excel.

## Tools and libraries

| For | Where |
| --- | --- |
| The terminal: check, describe and pack files, copy tables from and to databases | [`txtab` command](https://github.com/boligolov/txtab-rust/blob/master/cli/README.md) |
| Python | [txtab-python](https://github.com/boligolov/txtab-python) |
| TypeScript and JavaScript | [txtab-typescript](https://github.com/boligolov/txtab-typescript) |
| Go | [txtab-golang](https://github.com/boligolov/txtab-golang) |
| Rust | [txtab-rust](https://github.com/boligolov/txtab-rust) |
| R | [txtab-r](https://github.com/boligolov/txtab-r) |
| AI agents | [agent skill](skills/txtab/SKILL.md) |

## Is it ready?

The format, **Text Tables 1**, is a draft. You can use it today, but details may still change before 1.0, so keep your originals.

This is a good time to say what is missing or unclear: [open an issue](https://github.com/boligolov/txtab/issues). Questions are welcome too.

## What is in this repository

| Path | What |
| --- | --- |
| [guide/](guide/README.md) | The guide, for people who work with tables |
| [spec/](spec/README.md) | The specification, for people who build tools: the [core](spec/core.md) on one page and [as data](spec/core.json), and the optional [extensions](spec/extensions/README.md) |
| [fixtures/](fixtures/README.md) | Test files with expected results, for your own parser |
| [skills/txtab/](skills/txtab/SKILL.md) | The skill that teaches the format to AI agents |
| [website/](website/README.md) | txtab.dev, with the playground |

The file extension is `.txtab`, and the MIME type is `text/txtab`.

Text Tables borrows from many formats, and the guide says [what came from where](guide/prior-art.md). It follows [ExCSV](https://github.com/boligolov/excsv), which is closed now. The two are different formats, and Text Tables parsers don't read ExCSV files.

## License

[CC0 1.0](LICENSE.md): use it for anything, no permission needed. The libraries are MIT.
