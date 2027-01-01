# Archives

An extra: put a Text Tables file and the data it describes into one ZIP. It is smaller, and nothing gets lost on the way. The exact rules: [archives](../spec/extensions/archive.md).

```
sales.txtab.zip
├── sales.txtab          ← describes all the tables
├── customers.csv        ← a table in a CSV file
└── orders/              ← a table stored by column
    ├── 00-id.col
    ├── 01-customer_id.col
    └── 02-amount.col
```

`sales.txtab` is an ordinary file, and `reference=` in it names the files next to it, just as in a folder:

```
# texttables=1 tables=2
# table name=customers reference=customers.csv delim=comma primary-key=id
# column name=id type=long
# table name=orders reference=orders/ storage=columns primary-key=id
# column name=id type=long
# column name=customer_id type=long references=customers
# column name=amount type=decimal unit=USD
```

## Making one

Any ZIP program can do it. Two things to watch: `sales.txtab` goes in first, and the compression is the usual one, Deflate.

```bash
zip sales.txtab.zip sales.txtab customers.csv
```

The [`txtab` command](backup.md#from-csv-files) makes one from a folder of CSV files: `txtab pack exports -o sales.txtab.zip`.

To read one without a program that knows Text Tables, unzip it.

## What is inside, without unzipping

A program that writes an archive also copies the description, everything but the rows, into the comment of the ZIP file. Others can then show the tables, columns and notes at once, however large the data is.

If the archive has a password, the comment does not: anyone can read it, and the file names too. That is why it is left out of such archives.

## Storing a table by column

With `storage=columns` a table is a folder with one file per column, and each file has one value per line. It pays off for wide tables:

- A program reads two columns of two hundred without unpacking the rest.
- Values of one kind compress better together.
- A new column is a new file.

`txtab pack exports --columns -o sales.txtab.zip` stores tables this way, and `txtab extract sales.txtab.zip -t orders -c id,amount` unpacks only these two columns.

`section-size=10000` also cuts each column into files of ten thousand values, so a program can jump into the middle of a long table.

Only programs that know this extra can read such a table. If others should too, use a CSV file.
