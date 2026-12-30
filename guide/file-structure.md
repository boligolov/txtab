# File structure

```
# texttables=1                       ← first line
# meta-source shop database          ← about the whole file
# table name=orders rows=2           ← a table starts
# column name=id type=long           ← about this table
id;amount                            ← its rows
1;500.00
2;550.50
# table name=customers               ← the next table
id;name
7;Ann
```

A line that starts with `#` and a space is a **system line**: a keyword and what it says. Every other line is a record.

With one table you can leave out the `# table` line. Then everything above the rows describes both the file and its table.

## The first line

`# texttables=1` makes the file a Text Tables file. It can also say how the rows are written:

| Key | What it says | If left out |
| --- | --- | --- |
| `delim` | `semicolon`, `comma`, `tab`, `pipe`, or one other character | `semicolon` |
| `quote` | `double`, `single`, `none`, or one other character | `double` |
| `null` | A text that means "no value", such as `null=NULL` or `null=""` | an empty number or date, but not an empty text |
| `tables` | How many tables the file has | not checked |

Values with spaces go in double quotes, here and on every line made of `key=value` pairs: `title="Order date"`.

## The lines

| Keyword | What it is | More |
| --- | --- | --- |
| `--` | A comment | [Comments and notes](notes.md) |
| `value` | What a code in a column means | [Columns](columns.md#what-codes-mean) |
| `note` | A remark about the data | [Comments and notes](notes.md) |
| `sql-dql`, `sql-pre-data`, `sql-post-data` | SQL | [SQL](sql.md) |
| `meta-…` | Source, dates and other facts | [Metadata](metadata.md) |
| `table` | Starts a table | [Tables](tables.md) |
| `column` | Describes a column | [Columns](columns.md) |
| `foreign-key`, `unique`, `index` | Keys and indexes, also of several columns | [Tables](tables.md#keys) |
| `page`, `header` | Marks a part of a long table | [below](#long-tables-in-parts) |
| `agg-…` | An extra: totals | [Totals and roles](aggregates.md) |
| `link` | An extra: a link on one cell | [Links](links.md#a-link-on-one-cell) |

Lines about a table go above its rows, in any order. Between the rows only notes, comments and pages are allowed. A line of your own starts with `x-`: `# x-reviewed yes`.

## The rows

- **One record per line.** A value can't contain a line break; [write it as `\n`](columns.md#line-breaks-in-values).
- The first row names the columns. If there is none, say `header=0` on the `# table` line and [give each described column its position](columns.md#no-header-row).
- A value with the delimiter in it goes in quotes: `"Doe; Jo"`. A quote inside is doubled.
- An empty number or date means "no value"; an empty text needs [`null=""`](columns.md#empty-values) for that.
- A first value that starts with `#` goes in quotes, or the row looks like a system line.
- The file is UTF-8.

## Long tables in parts

Someone who sees only a part of a long table, for instance a language model with limited context, needs to know which part it is and what the columns are. A tool can mark this:

```
# texttables=1
# table name=orders rows=4
id;amount
# page table=orders rows=0-1
1;500.00
2;550.50
# page table=orders rows=2-3
# header id;amount
3;75.00
4;12.00
```

Pages change nothing in the table: a program skips these lines.
