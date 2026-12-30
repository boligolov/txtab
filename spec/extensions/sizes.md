# Extension: sizes

Status: draft · Text Tables 1 extension

Sizes known in advance, so that a program can plan before it reads the data: column widths, memory, a progress bar. The [rules for extensions](../core.md#extensions) apply.

```
# texttables=1
# table name=customers rows=3 columns=2 data-size=31
# column name=id type=long max-value-length=2
# column name=name type=string max-value-length=10
id;name
1;Ann
2;Smith, Bob
10;
```

| Key | On | Meaning |
| --- | --- | --- |
| `columns` | `table` | Number of fields in each record |
| `data-size` | `table` | Approximate size of the data in bytes |
| `max-value-length` | `column` | Length of the longest value in characters |

All three are optional, non-negative integers. `columns` and `max-value-length` are claims, like [`rows=`](../core.md#tables): true when present. A tool that changes the data updates them or drops them. For a `reference=` table they describe the external file.

## `data-size`

The bytes that the table's data takes: for native data, from its first record to its last line break, system lines between included; for a `reference=` table, the size of the file, or of all its [column files](archive.md#tables-stored-by-column). It is for estimates only, and a difference is never reported.

## `max-value-length`

A program that renders the table can set column widths from it without reading all the data first.

- A character is a Unicode code point: `Привет` is 6. Bytes and UTF-16 units give other numbers.
- A value is counted as a reader returns it, after unquoting and [unescaping](../core.md#escapes): quotes do not count, and `\n` in a column with `escape=backslash` is one character. A null counts as 0.
- The header cell is not counted. A renderer that shows it takes the larger of the two lengths.
- It describes the data and does not limit it. The limit is `len-max` of the [constraints](constraints.md).
- A renderer **MUST NOT** cut or reject a longer value because of it.

Characters are not screen cells: a CJK character or an emoji usually takes two, a combining mark none. For such text the number is an estimate, and a renderer that needs exact alignment measures the values.

## Codes

| Code | Severity | Verify | When |
| --- | --- | --- | --- |
| `size-invalid` | WARN | FAIL | A value that is not a non-negative integer. It is ignored. |
| `columns-mismatch` | WARN | FAIL | `columns=` differs from the number of fields in the first record. A table without records is not checked. |
| `max-value-length-mismatch` | — | FAIL | `max-value-length=` is not the actual length. Not checked when the column is bound to nothing. |
