# Open it in your tools

A Text Tables file with one table is a CSV with `#` lines in it. Tell your tool two things: skip lines that start with `#`, and use `;` as the delimiter. The first is off by default almost everywhere, and most tools expect a comma.

| Tool | How |
| --- | --- |
| pandas | `pd.read_csv("orders.txtab", sep=";", comment="#")` |
| Polars | `pl.read_csv("orders.txtab", separator=";", comment_prefix="#")` |
| DuckDB | `SELECT * FROM read_csv('orders.txtab', delim=';', comment='#', header=true)` |
| R | `read.csv("orders.txtab", sep=";", comment.char="#")` |
| Command line | `grep -vE '^#( \|$)' orders.txtab` |

If the first line names another delimiter, such as `delim=comma`, use that one.

These tools see the rows and nothing else. Types, notes and SQL stay in the file for you and for programs that know Text Tables.

## Tools without comments

Excel, LibreOffice, PostgreSQL `COPY` and Python's `csv` module can't skip `#` lines. Either remove them first:

```bash
grep -vE '^#( |$)' orders.txtab > orders.csv
```

or, if the tool can skip a number of lines at the top, skip the lines above the header row. That works only when no notes stand between the records.

## Several tables

These tools would read a file with several tables as one long table. Use one file per table if people will open it without a Text Tables reader, or keep the tables in CSV files and [describe them from outside](tables.md#data-in-a-file-next-to-it).

## Writing a file

Write the first line and your remarks, then let your tool append the rows:

```python
with open("orders.txtab", "w", encoding="utf-8", newline="") as f:
    f.write("# texttables=1\n")
    f.write("# note November snapshot; refunds are processed separately\n")
    df.to_csv(f, sep=";", index=False)
```

Two things to watch:

- **Line breaks inside values.** One record is one line, so replace them first, or write them as `\n` and add [`escape=backslash`](columns.md#line-breaks-in-values) to the column.
- **Values with `#`.** Put them in quotes, or a tool that skips comments may cut the row at the `#`. In pandas, `quoting=csv.QUOTE_NONNUMERIC` quotes every text.

## Checking that nothing changed

For a backup, or a file you send to someone, keep a checksum next to it. Text Tables has nothing of its own for this: the usual checksum files work.

```bash
sha256sum orders.txtab orders.csv > orders.txtab.sha256
sha256sum -c orders.txtab.sha256
```

The first command writes the file, the second one checks it. Include the CSV files that the `.txtab` file describes: its own checksum says nothing about them. On a Mac the command is `shasum -a 256`.

Any edit changes the checksum, a new note too. Write it again after you change something on purpose.

## Programs that know Text Tables

The [`txtab` command](https://github.com/boligolov/txtab-rust/blob/master/cli/README.md) checks files, describes CSV files, packs them into one file and back, writes `CREATE TABLE`, and [moves tables between a file and a database](backup.md). There are libraries for [Python](https://github.com/boligolov/txtab-python), [Rust](https://github.com/boligolov/txtab-rust), [TypeScript](https://github.com/boligolov/txtab-typescript), [Go](https://github.com/boligolov/txtab-golang) and [R](https://github.com/boligolov/txtab-r), all with examples on [one page](https://texttables.dev/libraries/), and a [skill for AI agents](https://texttables.dev/agents/). The [playground](https://texttables.dev/playground/) checks a file in the browser.
