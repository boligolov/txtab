# Tables

A file with one table needs no `# table` line. Write one to name the table, to count its rows, or to put several tables in a file.

```
# table name=orders rows=1200 primary-key=id
```

| Key | What it says |
| --- | --- |
| `name` | A name, so that notes, keys and people can refer to it |
| `description` | What the table holds |
| `schema` | The database schema it comes from |
| `sql-name` | Its name in the database, if that is not a simple name, or if another table of the file has it: `name=old_orders schema=archive sql-name=orders` |
| `rows` | How many records it has, without the header row |
| `header` | `0` if the first row is already data; columns then need [`index=`](columns.md#no-header-row) |
| `primary-key` | The column that identifies a record, or several: `primary-key=order_id,line` |
| `reference` | The CSV file that holds the data, see [below](#data-in-a-file-next-to-it) |
| `encoding` | The encoding of that file, if it isn't UTF-8 |
| `delim`, `quote`, `null` | How this table is written, if not like the rest |

`rows=` is optional and useful: a file cut off on the way is noticed. Update it when you add records.

## Several tables

```
# texttables=1
# table name=orders primary-key=id
# column name=id type=long
# column name=customer_id type=long references=customers
id;customer_id
1001;7
1002;8
# table name=customers primary-key=id
# column name=id type=long
id;name
7;Ann
8;Bob
```

Each table runs until the next `# table` line.

## Keys

- `primary-key=id`: every record has its own `id`. This is also how [notes](notes.md#pointing-at-something) find a record.
- `references=customers` on a column: its values are primary keys in `customers`. The table may come later in the file.
- When a key has several columns, use a line of its own: `# foreign-key columns=order_id,line references=order_lines`. `on-delete=cascade` there says what a database does when the order is deleted, `on-update=cascade` when its key changes.
- `# unique columns=client_id,number`: no two records have the same pair. `# index columns=placed`: the database keeps an index.

Programs use this to join tables. Nobody checks that every order has its customer: a part of a database is a valid file.

## Data in a file next to it

A CSV you can't or shouldn't change can be described from outside:

```
# texttables=1
# meta-source nightly vendor dump
# table name=orders reference=orders.csv delim=comma primary-key=id
# column name=id type=long
# column name=amount type=decimal unit=EUR
# note col=amount Without VAT
# table name=clients reference="exports/clients 2026.csv" delim=semicolon encoding=windows-1251
# column name=id type=long
```

- The CSV files stay exactly as they are.
- Write the delimiter for each file. `;` is the default only for rows inside a `.txtab` file.
- `encoding=` names the encoding of the CSV if it isn't UTF-8.
- The path starts from the folder of the `.txtab` file and can't leave it.

One small file can describe a whole folder of exports this way.
