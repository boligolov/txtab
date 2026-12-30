# SQL fixtures (Text Tables 1)

For libraries that write SQL: `CREATE TABLE` from a description by the rules of [`spec/ddl.json`](../../spec/ddl.md), and the [SQL a file has of its own](../../spec/core.md#sql). The rules for files are those of [`fixtures/README.md`](../README.md); the manifest is `fixtures.yaml`, with `fixtures.json` as its mirror.

`NNN_<slug>.<dialect>.sql` is what a file gives for one dialect of `ddl.json`:

- every statement, then `;` and a line break;
- first the statements before the data, then the line `-- data`, then those after it.

The page about [`CREATE TABLE`](../../spec/ddl.md) is informative, so another way to write the same SQL is no error in the format. Our libraries write exactly these bytes. Every file here ran without an error in the version of the database that `ddl.json` names.

| Field | Meaning |
| --- | --- |
| `exercises` | Headings of `core.md` or `ddl.md`, as `core#keys`, or an extension |
| `schemas` | `true`: made with the schemas of the file, as if the user asked for them |
| `refused` | Dialects for which the tables cannot be made: an error, and no `.sql` file |
| `reported` | Dialects for which something is lost and has to be reported, `warnings` of `ddl.json` not counted. The words are up to the library. |
| `before` | By dialect with a version, the statements before the data |
| `extract` | By dialect and keyword, the statements of the `sql-` lines meant for it, in the order to run them, with the scripts of `reference=` read. `{}`: none |
| `extract_error` | Dialects whose script cannot be read |

`python3 generate/make_expected.py` writes the `.sql` files, `refused` and `reported` with the Python library. After that, run them in the databases.
