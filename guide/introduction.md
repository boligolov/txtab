# Introduction

Someone sends you a CSV. Is `amount` in dollars or euros? Why is one of them empty? Which query produced these rows, and can you run it again? The answers are in a chat, in a README, or in the head of whoever made the export.

Text Tables puts them in the file. It is still a text file with rows. The lines that start with `#` carry the rest.

## Step by step

Start with a CSV and put one line above it:

```
# texttables=1
id;placed;amount;customer
1;2026-10-30;500.00;Smith, Ann
2;2026-10-31;550.50;Lee, Bo
3;2026-11-01;;Doe, Jo
```

This is a complete Text Tables file. The delimiter is `;`, so commas in names and texts need no quotes. If your data uses another one, say so: `# texttables=1 delim=comma`.

**Say what you know**, in plain words:

```
# texttables=1
# note Amounts are empty until the invoice is issued
id;placed;amount;customer
1;2026-10-30;500.00;Smith, Ann
2;2026-10-31;550.50;Lee, Bo
# note Paid twice, refund pending
3;2026-11-01;;Doe, Jo
```

The first note is about the file. The second one stands under order 2 and is about order 2.

**Keep the query** that produced the rows:

```
# sql-dql postgres SELECT id, placed, amount, customer FROM orders WHERE placed >= '2026-10-30'
```

**Describe the columns** that need it:

```
# column name=amount type=decimal unit=USD
```

Put together:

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

Stop wherever the file is useful enough. Only the first line is required.

## What to expect

- **Your data stays as it is.** Reading a file never changes a value or fills in an empty one.
- **Ordinary tools still work.** Anything that can skip `#` lines reads a file with one table as CSV: [pandas, R, DuckDB and others](tools.md).
- **People and programs read the same lines.** `unit=USD` is as clear to you as it is to a script or a language model.
- **Extras don't get in the way.** A program that doesn't know a line skips it.

## When something else fits better

- **Large data that only programs read:** Parquet is smaller and faster.
- **Nested data:** use JSON. A table has rows and columns.
- **A workbook with formulas and formatting:** use a spreadsheet. Text Tables has no formulas; it stores values.

Next: [comments and notes](notes.md), or [SQL](sql.md).
