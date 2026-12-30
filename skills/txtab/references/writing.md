# Writing and editing Text Tables

Produce files that CSV tools can still read, and keep every declaration true for the rows it describes.

## Pick the shape

| Situation | Shape |
| --- | --- |
| You create the data (an export, a snippet for a person or a model) | the rows in the `.txtab` itself |
| Several related tables | one `.txtab` with a `# table` line for each |
| The CSV already exists and must not change | a `.txtab` next to it with `# table … reference=file.csv delim=comma` and no rows |
| Shipping data and its description together, or a wide table | `.txtab.zip`, see [archives.md](archives.md) |

## A small correct file

```
# texttables=1
# meta-source shop_db.orders
# table name=orders rows=2 primary-key=id
# meta-grain one row per order
# column name=id type=long
# column name=amount type=decimal(12,2) unit=USD description="Order total, VAT included" role=measure agg=sum
# column name=customer type=string
# agg-sum ;750.50
id;amount;customer
1;500.00;Smith, Ann
2;250.50;"Lee; Bo"
```

## Rules

- **Generate rows with code, never type them out.** Use a CSV writer (Python `csv.writer(f, delimiter=";", lineterminator="\n")`), and compute `rows=` and `agg-*` from the same list in the same script.
- **Line 1 is `# texttables=1`**, ASCII only. Data you write needs no `delim` or `quote`: it is `;` and `"`. If you put system lines on top of an existing comma-separated CSV, write `delim=comma`.
- **System lines start with `# `.** The prefix cannot be changed. **Quote a first field that starts with `#`**, or with spaces and `#`, and preferably every field that contains `#`: CSV tools take it for a comment.
- **One record per line.** For values with line breaks, put `escape=backslash` on the column and write `\n`, and `\\` for a backslash.
- **Nulls**: leave the field empty. In a `string`, `binary` or untyped column with nulls add `null=""`; with both nulls and empty texts use a marker, `null=\N`. A record of one empty field is written `""`.
- **Values** in the notation of the type: `1234567.50` without grouping, `2026-11-01`, `2026-11-01T14:30:00Z`, `true`.
- **Names are identifiers**: `[A-Za-z_][A-Za-z0-9_]*`. When the header cell is something else, keep it and add `title="Сумма, руб."`.
- **A `column` line for every column**, with `type=`, plus `unit=` and `description=` where they help. Sizes, `required=1`, `primary-key=` and `references=` make a `CREATE TABLE` possible without SQL lines. Several columns together: `# unique columns=a,b`, `# foreign-key columns=a,b references=t`.
- **`meta-grain`** whenever it is not obvious what a row is; `meta-as-of` for a snapshot.
- **Money**: `unit=<ISO 4217>`. A currency per row: `unit=@cur`, `cur` being a declared column, and no money aggregates.
- **Codes**: `# value col=status 2 In progress`.
- **`rows=` and `agg-*` are optional, but must be true.** Never estimate them. `agg-*` has one value per column, in header order, with the table's delimiter.
- **Other notations stay in a file you only describe**: `type=string parse-as=date format=dd.MM.yyyy`, `parse-as=decimal decimal-mark="," group-mark=" "`.
- **SQL**: one statement per line, `# sql-pre-data postgres CREATE TABLE …`; a long script in a file, `# sql-pre-data postgres reference=schema.sql`. Only for what the columns do not say.
- **Notes**: `# note`, an address, then plain text without quotes: `# note key=1002 col=amount Disputed`. Prefer `key=` to `row=` when there is a primary key. In a file with one table, put system lines above the data, so that simple tools can skip them.
- In a table block a usual order is `table`, `meta-*`, `column`, `value`, `foreign-key`, `note`, `sql-*`, `agg-*`.

Check the result: `txtab verify FILE` if it is installed, otherwise read it back with `scripts/read_txtab.py`.

## Editing an existing file

- **Keep** comments, notes, unknown lines and attributes, and the way values are written. A comment or note between the records moves with the record above it.
- **Rows added, removed or changed** → correct or drop `rows=`, `agg-*`, `order=`, `max-value-length=`, `data-size=` and `page` lines. Correct `row=` in `note` and `link`; `key=` needs no change. Drop a note only with its record.
- **Column renamed** → the header cell, `column name=`, and every place that names it: `primary-key=`, `references=`, `foreign-key`, `unique`, `index`, `value`, `note` and `link` `col=`, `{old}` in `link=`, `unit=@old`. SQL by hand.
- **Column added or removed** → the header row, every record, every `agg-*` line, `columns=`.
- **Table added or removed** → `tables=` on line 1.
- **Files named by `reference=`** → never edit them.
