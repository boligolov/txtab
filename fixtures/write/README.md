# Writing fixtures (Text Tables 1)

For libraries that write files. The rules for files are those of [`fixtures/README.md`](../README.md); the manifest is `fixtures.yaml`, with `fixtures.json` as its mirror. The [core](../../spec/core.md) leaves some choices to a writer, such as the order of keys. Our libraries make the same ones, so results are compared byte by byte.

`error: true` means that the library refuses, and there is no expected file.

## `edit/`: changing a file

`NNN_<slug>.txtab` is the file before, `NNN_<slug>.expected.txtab` after the `edits`, done one after another. `table` is a position from 0; a record is named by its position at that moment.

| Edit | Meaning |
| --- | --- |
| `order: [2, 0, 1]` | The records in another order |
| `remove: 1` | Without this record |
| `add: {column: value}`, `at: 1` | A new record before this position; columns that are not given are null |
| `row: 1`, `set: {column: value}` | Other values in a record |
| `keys: [[key, value], …]` | Keys of the `# table` line, one after another |
| `column: name`, `keys: […]` | The same for a `# column` line, which is added when there is none |

A column is a name, the text of a header cell, or a position. `null` as a value is a null; as a key it takes the key out. A list is a key written several times.

What the files show:

- A file without changes comes out the same, byte for byte. A record without changes, and a field without changes in a changed record, stay as written.
- A comment, a note without an address, or an unknown line between the records goes with the record above it.
- A note or a link with an address goes with the record it is about; `row=` and `key=` are corrected. A comment above a removed line goes with it.
- When the records are others, `rows=` is corrected, and aggregates and `# page` lines go. When only their order is another, aggregates stay. `order=` and `max-value-length=` stay while they are true.
- A changed key keeps its place on the line, a new one goes to the end. A new `# column` line goes after the last one, or else after the `# table` line or the first line.

## `new/`: a new file

`lines` are system lines of the file block without `# `. Each of `tables` has a `name`, `columns` with their attributes, `rows` as texts or null, and maybe `keys` for the table line and `lines` after the columns.

- The order on a table line is `name`, `rows`, then `keys` as given. On a column line it is `name`, `title`, `sql-name`, `type`, `unsigned`, `required`, `unique`, `null`, `escape`, `enum`, `default`, `default-by`, `identity`, `sql-type-…`, `unit`, `description`.
- `null=` and `escape=` are chosen by the data. The marker is empty; if the column also has empty texts it is `\N`, with more `N` until no value is the same.
- `default` is given as it is meant, and written with escapes when the column has them.
- A value that does not fit its type is refused.

`python3 generate/make_expected.py` writes the expected files with the Python library.
