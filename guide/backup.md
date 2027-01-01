# Backup and documentation

A database table in a text file, with its types, keys and comments, is two things at once: a copy you can put back, and a page that says what the data is. The [`txtab` command](https://github.com/boligolov/txtab-rust/blob/master/cli/README.md) makes and reads such files. It works with PostgreSQL, MySQL, MariaDB and SQLite.

Ready programs for Windows, Linux and macOS are on the [releases page](https://github.com/boligolov/txtab-rust/releases). Or, with [Rust](https://rustup.rs) installed:

```bash
cargo install txtab-cli --version 1.0.0-beta.1
```

## From a database into a file

```bash
txtab dump postgres://ann@localhost/shop -o shop.txtab
```

The file has the tables, their description and their data:

```
# texttables=1
# meta-source postgres shop
# meta-exported 2027-01-01T12:51:16Z
# meta-tool txtab
# table name=customers rows=2 primary-key=id
# column name=id type=long identity=1
# column name=name type=string(80) required=1
id;name
7;Ann
8;Bob
# table name=orders rows=2 primary-key=id description="Paid and open orders"
# column name=id type=long identity=1
# column name=customer_id type=long required=1
# column name=amount type=decimal(12,2) min=0
# column name=status type=string enum=new|paid|sent default=new
# foreign-key columns=customer_id references=customers.id on-delete=cascade
# index columns=customer_id
id;customer_id;amount;status
1;7;500.00;paid
2;8;550.50;new
```

- The database is only read, and all tables are from the same moment.
- Name the file `shop.txtab.zip` and it is an [archive](archive.md), several times smaller.
- `-t orders` takes one table, and can be repeated. `--no-data` takes the description only: a text you can keep in git to see how the tables change.
- Leave the password out of the address. The program finds it where `psql` does, in `PGPASSWORD` or `~/.pgpass`; for MySQL and MariaDB it is `MYSQL_PWD`.

The addresses of the others are `mysql://user@host/shop`, `mariadb://user@host/shop` and `sqlite:shop.db`.

## And back

```bash
txtab restore shop.txtab postgres://ann@localhost/shop_copy
```

This makes the tables, loads the rows, then adds the indexes and foreign keys. At the end it counts the records.

- **It never drops or changes a table.** If there is a table with that name already, it stops. Restore into an empty database.
- **All or nothing.** After a failure the database is as it was. MySQL and MariaDB can't take back a `CREATE TABLE`: there, tables made before the failure stay.
- **The file is checked first**, with its checksum. If something is wrong, nothing is done.
- **The other database may be of another kind.** A dump of SQLite goes into PostgreSQL. What the new one can't do is listed, such as a length that is not limited.

Try it before you need it: a backup that was never restored is a hope.

For SQL Server, Oracle, ClickHouse and DuckDB, `txtab ddl` writes the SQL, and their own programs run it:

```bash
txtab ddl duckdb shop.txtab --data | duckdb shop.duckdb
```

## What doesn't come along

A file of tables is less than a database. `dump` lists what it left out:

```
not in the file: trigger
not in the file: view (3)
```

| | |
| --- | --- |
| Comes along | tables, columns, types, defaults, primary and foreign keys, unique sets, plain indexes, comments on tables and columns, numbering of new records |
| Comes along in part | `CHECK`: bounds, lengths and lists of values do, other conditions don't |
| Stays behind | views, triggers, functions, rules for rows, partitions, indexes on an expression or on a part of the records, formulas of computed columns |

Users and their rights are not in the file either, and the list doesn't mention them.

To keep a view, write it into the file yourself, as [SQL](sql.md):

```
# sql-post-data postgres CREATE VIEW paid AS SELECT * FROM orders WHERE status = 'paid'
```

If you need the whole database back exactly as it was, use its own tool, such as `pg_dump`. A Text Tables file is for the other cases: a few tables to keep for years, to send to someone, to compare, or to move to another database.

## SQL in the file runs only when you say so

`restore` stops when it finds such lines, and shows them:

```
shop.txtab has SQL of its own. Read it, then allow it with --run-sql:
  line 5: CREATE VIEW paid AS SELECT * FROM orders WHERE status = 'paid'
```

Read them first, above all in a file from someone else: with `--run-sql` they can do anything you can. Queries in `sql-dql` lines never run.

## Schemas

In PostgreSQL `dump` takes the tables of `public`. Name others to get them, each table with its `schema`:

```bash
txtab dump postgres://ann@localhost/shop --schema sales --schema hr -o shop.txtab
txtab restore shop.txtab postgres://ann@localhost/shop_copy --schemas
```

`--schemas` puts each table back into its schema, and makes the schemas that are missing. Without it all tables go where the connection points, usually `public`.

## Is it still the same file?

`dump` writes a checksum next to the file, `shop.txtab.sha256`. Keep the two together.

```bash
txtab verify shop.txtab
```

```
shop.txtab: ok: customers (2 records), orders (2 records); shop.txtab.sha256 matches
```

`verify` also checks the data against its description: types, the number of records, primary keys, allowed values. `sha256sum -c shop.txtab.sha256` checks the sum without any program of ours.

After you change the file on purpose, such as adding a note, write the sum again with `txtab sum shop.txtab`.

## The schema in git

To follow how the tables change, leave out the rows and the time of the export:

```bash
txtab dump postgres://ann@localhost/shop --no-data --no-time --no-sum -o schema.txtab --force
```

The file changes only when the schema does.

## From CSV files

No database is needed. A folder of exports becomes one file, and comes back:

```bash
txtab describe exports                     # a description next to each CSV file
txtab pack exports -o shop.txtab.zip       # all of them, with their data, in one file
txtab extract shop.txtab.zip -o csv        # each table as a CSV file
txtab extract shop.txtab.zip -t orders -c id,amount
```

`describe` guesses the types. Correct its `.txtab` files where it is wrong, and add units and notes: `pack` takes them along.

Your files stay where they are. If you only need the packed file, `txtab pack exports -o shop.txtab.zip --delete-sources` deletes the CSV files and their descriptions afterwards. It checks the new file first, and deletes nothing when something was left out of it.

## A page for people

The description in the file is also its documentation. `peek` shows it without the rows, and `doc` makes a page of Markdown:

```bash
txtab peek shop.txtab
txtab doc shop.txtab -o shop.md
```

| Column | Type | Values |
| --- | --- | --- |
| `id` | `long` | primary key, numbered by the database |
| `customer_id` | `long` | required |
| `amount` | `decimal(12,2)` | from `0` |
| `status` | `string` | one of `new`, `paid`, `sent`, default `new` |

The page has the tables with their keys, [notes](notes.md), the meaning of [codes](columns.md), the [source and dates](metadata.md), and the queries from `sql-dql` lines. What you add to the file shows up there: a `description`, a `unit`, a note about a strange column.

Comments in the database are part of it. Write them once, with `COMMENT ON COLUMN` in PostgreSQL, and every dump brings its documentation along.
