# Extension fixtures (Text Tables 1)

One directory per [extension](../../spec/core.md#extensions): `constraints/`, `formats/`, `analytics/`, `sizes/`, `links/`, `archive/`. Naming, companion files and the general rules are those of [`fixtures/README.md`](../README.md); the manifest is `fixtures.yaml`, with `fixtures.json` as its mirror.

- `extensions` lists the extensions a reader needs for the fixture. A runner skips an entry that names one it does not implement.
- Every `.txtab` file here also reads without a FAIL in a reader that knows only the core, with the same data. A core runner **SHOULD** check that. A table with `storage=columns` has no data there (`reference-not-found`).
- The `.txtab.zip` files are written by `generate/make_extension_archives.py`, never by hand.

| `expect` field | Meaning |
| --- | --- |
| `parse`, `error_kind` | `fail` and the one FAIL code, for an archive that cannot be read; absent means `ok` |
| `warnings` | All WARN codes, of the core and of the listed extensions, as a multiset |
| `verify` | `fail` when a validator that knows the listed extensions fails the file; absent means `ok` |
| `verify_errors` | Codes only a validator reports, as a multiset; absent means none |
| `tables[k].parsed` | `{column: [values]}` for columns with keys of the formats extension, in core notation. `null`: a null, or a value that cannot be read. With `separator`, a list of parts per value. |
| `tables[k].links` | `{column: [URLs]}` for all columns that have a link, one per record. `null`: the cell has none, or its URL is not safe. `{}`: no column has one. |
| `tables[k].rows_read`, `header_cells`, `records`, `bindings` | As in the [core suite](../core/README.md#manifest). For column files, `header_cells` are the names in the file names. |

`python3 generate/check_extensions.py` checks files, codes, anchors and the mirror, and `spec/extensions.json` against its schema and the pages.
