# SQL

Data often comes from a database and often goes into one. Keep the SQL for both next to the rows.

```
# texttables=1
# table name=orders primary-key=id
# column name=id type=long
# column name=amount type=decimal unit=USD
# sql-dql postgres SELECT id, customer_id, amount FROM shop.orders WHERE placed >= '2026-11-01'
# sql-pre-data postgres CREATE TABLE orders (id bigint PRIMARY KEY, customer_id bigint, amount numeric(12,2))
# sql-post-data postgres CREATE INDEX orders_customer ON orders (customer_id)
id;customer_id;amount
1;7;500.00
2;8;550.50
```

| Line | What goes there |
| --- | --- |
| `sql-dql` | Queries to keep: where the data came from, examples of use |
| `sql-pre-data` | What must exist before the rows are loaded: tables, schemas, types |
| `sql-post-data` | What is better added after: indexes, foreign keys, constraints |

After the keyword comes the database, then the statement as you would type it. Nothing is quoted or escaped. One line holds one statement.

## Where the data came from

A `sql-dql` line is the shortest answer to "how did you get this?". Whoever receives the file can run the query again, check the filter, or change the dates. It never takes part in loading the data.

## Before and after

The split is the one `pg_dump` uses, for two reasons:

- Loading rows into a table without indexes is faster.
- A foreign key can be written with its table, even if the table it points at comes later in the file. All `sql-post-data` lines run after all the data is loaded.

The order is: every `sql-pre-data` line from top to bottom, the data, every `sql-post-data` line from top to bottom. SQL above the first `# table` line belongs to the whole file, such as `CREATE SCHEMA`.

## Several databases

Write a line for each. A program takes the ones for its database:

```
# sql-pre-data postgres CREATE TABLE orders (id bigint PRIMARY KEY, amount numeric(12,2))
# sql-pre-data mysql CREATE TABLE orders (id BIGINT PRIMARY KEY, amount DECIMAL(12,2))
# sql-pre-data clickhouse CREATE TABLE orders (id Int64, amount Decimal(12,2)) ENGINE = MergeTree ORDER BY id
```

Known names: `ansi` (standard SQL), `postgres`, `mysql`, `mariadb`, `sqlite`, `duckdb`, `mssql`, `oracle`, `db2`, `clickhouse`, `snowflake`, `bigquery`, `databricks`. Add a version when it matters, with hyphens and no dots: `postgres-17`, `mysql-8-4`. Another name works too, with a warning.

## Long scripts

Put them in a file next to the data:

```
# sql-pre-data postgres reference=schema.sql
```

## Nobody runs it for you

A program that reads the file never runs the SQL in it, and other tools run it only when you ask. Read the SQL in a file from someone else before you run it, like any script.
