# Extension: archives

Status: draft · Text Tables 1 extension

A Text Tables file and the data it describes in one ZIP, and tables stored column by column. The [rules for extensions](../core.md#extensions) apply.

```
sales.txtab.zip
├── sales.txtab          ← main file, the first entry
├── orders/              ← a table stored by column
│   ├── 00-id.col
│   ├── 01-customer_id.col
│   └── 02-amount.col
└── customers.csv        ← a table in a CSV file
```

with `sales.txtab`:

```
# texttables=1 tables=3
# meta-source warehouse snapshot
# table name=orders reference=orders/ storage=columns rows=2 primary-key=id
# column name=id type=long
# column name=customer_id type=long references=customers
# column name=amount type=decimal unit=USD
# table name=customers reference=customers.csv delim=comma rows=2 primary-key=id
# column name=id type=long
# table name=currencies rows=1
code
USD
```

The main file is an ordinary `.txtab`. There is no separate manifest, and the tables of one archive may be stored in different ways.

## The archive

- An archive is a ZIP file with the extension `.txtab.zip` and the media type `application/txtab+zip`.
- **The main file is the first entry** of the ZIP's central directory. Its name ends with `.txtab` and has no `/`. A writer names it after the archive (`sales.txtab.zip` has `sales.txtab`), or `data.txtab`. A reader does not compare the two names: people rename archives.
- [`reference=`](../core.md#external-data) of a table and of a [SQL line](../core.md#sql) names an entry of the archive, compared exactly. The path follows the rules of the core and cannot leave the archive. When there is no such entry, a reader **MAY** look for the file next to the archive.
- Entries that nothing refers to are attachments. A reader ignores them.
- A writer writes each name once, in UTF-8, with `/` between the segments.

### Compression and passwords

- A reader **MUST** support entries that are stored or compressed with Deflate, and ZIP64. Other methods are optional, so a writer **SHOULD NOT** use them.
- Entries **MAY** be encrypted. The password comes from the user and **MUST NOT** be written into the file or the archive.
- An entry that a reader cannot open, because of its method, a password or damage, is like a missing file: `reference-not-found`. If it is the main file, there is nothing to read: `archive-unreadable`.

### Description in the ZIP comment

The comment of the archive holds the description of the tables, so that a tool can show it without unpacking anything.

- It is the main file without its data and comments: the first line, the file block, and each `# table` line with its block. Everything between a table's first record and the next `# table` line is left out, and so are `# --` lines and empty lines. The text is UTF-8.
- A writer **SHOULD** write it. The names and the comment of an encrypted archive are open to everyone: there a writer **MUST NOT** write it unless the user asks.
- **A ZIP comment has at most 65,535 bytes.** If the description is longer, the writer leaves out lines and puts `# meta-comment-truncated` right after the first line. The first line and all `# table` lines always stay; if they alone do not fit, there is no comment. The other lines are added level by level, for all tables at once. The first level that does not fit is left out together with all that follow:

  | Level | Lines |
  | --- | --- |
  | 1 | `meta-*` |
  | 2 | `column` |
  | 3 | `value`, `foreign-key`, `unique`, `index` |
  | 4 | `agg-*` |
  | 5 | `sql-pre-data`, `sql-post-data` |
  | 6 | `sql-dql` |
  | 7 | `note`, `link` and all others |

- The comment is a copy, and the main file wins. A tool that changes the main file writes the comment again or drops it.
- A comment that does not start with `# texttables=` is somebody's remark about the ZIP, and no error.

## Tables stored by column

```
# table name=orders reference=orders/ storage=columns rows=2
```

With `storage=columns` a table is a directory with one file per column, in an archive or on a disk. A program can read two columns of two hundred without unpacking the rest, and values of one type compress well.

| Key on `table` | Value | Meaning |
| --- | --- | --- |
| `storage` | `rows` (default), `columns` | `columns`: `reference=` names a directory of column files, and ends with `/` |
| `section-size` | integer, at least 1 | Records per file, see [Sections](#sections). Only with `storage=columns`. |

- **File names** are `<index>-<name>.col`: the zero-based position of the column, with zeros in front so that the names sort, and the `name` of its `column` line. A column without a `name` is `<index>.col`. The indexes run from 0 without gaps. A reader ignores other files.
- **A file holds one value per line**, in the order of the records. Every value ends with a line break, LF or CRLF, so an empty line is an empty value. After the last value the line break **MAY** be missing, unless the value is empty.
- **Values are not quoted**, and `delim` and `quote` are not used. A value with a line break needs [`escape=backslash`](../core.md#escapes).
- `null` and `encoding` apply as to any `reference=` table. A line that starts with `#` is a value.
- **There is no header row.** Column names come from the file names: with `header=1` a column binds by its `name`, and `title` is only for display; with `header=0` it binds by `index`.
- A core reader has no such data. For it the table is `reference-not-found`: a description without records.

### Sections

With `section-size=` each column is a directory of files instead of one file, so that a program can jump to a record without reading everything before it:

```
orders/
├── 00-id/
│   ├── 000000.col       ← records 0 to 9999
│   └── 010000.col       ← from record 10000
└── 01-amount/
    ├── 000000.col
    └── 010000.col
```

- The directory is named like the column file, without `.col`. A file in it is named after its first record, with zeros in front.
- Every file holds `section-size` records, the last one what is left. Record *n* is in the file that starts at *n* − *n* mod `section-size`.
- Ten thousand records per file is a good start.

## Safety

An archive may come from anyone.

- A tool that unpacks entries to a disk checks every name itself, by the rules for paths in the core: attachments too can be called `../../x`.
- A few kilobytes can unpack into gigabytes. A reader **SHOULD** have a limit, and count what it really unpacks: sizes written in the archive may be false.

## Codes

| Code | Severity | Verify | When |
| --- | --- | --- | --- |
| `archive-unreadable` | FAIL | — | Not a ZIP file, its first entry is not a main file, or the main file cannot be opened. |
| `archive-comment-mismatch` | — | FAIL | The comment starts with `# texttables=`, but is not UTF-8, or is not the description of the main file; with `# meta-comment-truncated`: it lacks the first line or a `# table` line, or has other lines or another order than the main file. |
| `storage-invalid` | WARN | FAIL | A value outside the table above; `storage=columns` without a `reference=` that ends with `/`; `section-size` without `storage=columns`. Once per key, which is ignored. |
| `storage-mismatch` | WARN | FAIL | The column files do not make a table: an index is missing or there twice, the columns have different numbers of values, or the sections are not cut as `section-size=` says. Once per table, which then has no data. |

A directory without column files is `reference-not-found`. A number of records other than `rows=` is `rows-mismatch`. Both are codes of the [core](../core.md#conformance).
