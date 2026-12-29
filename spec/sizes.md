# Extension: sizes

Status: draft · Text Tables 1 extension

Sizes known in advance, so that a program can plan before it reads the data. This page defines `max-value-length`. The table keys `columns=` and `data-size=` are still described in [tables.md](tables.md).

## `max-value-length`

```
# texttables=1
# table name=customers rows=3
# column name=id type=long max-value-length=2
# column name=name type=string max-value-length=10
id;name
1;Ann
2;Smith, Bob
10;
```

`max-value-length=` on a `column` line is the length, in characters, of the longest value in the column. A program that renders the table can set column widths from it without reading all the data first.

- A character is a Unicode code point: `Привет` is 6. Bytes and UTF-16 units give other numbers.
- A value is counted as a reader returns it, after unquoting and [unescaping](core.md#escapes): quotes do not count, and `\n` in a column with `escape=backslash` is one character. A null counts as 0.
- The header cell is not counted. A renderer that shows it takes the larger of the two lengths.
- It is a claim, like [`rows=`](core.md#tables): optional, a non-negative integer, and true when present. A tool that changes the column's values updates it or drops it. For a `reference=` table it describes the external file.
- It describes the data and does not limit it. The limit is `len-max` of the [constraints](columns.md#constraints).
- A reader does not check it, and ignores a value that is not a non-negative integer. A renderer **MUST NOT** cut or reject a longer value because of it.
- A validator that knows this extension reports a value that is not a non-negative integer or not the actual length: `max-value-length-mismatch` (FAIL in a validator).

Characters are not screen cells: a CJK character or an emoji usually takes two, a combining mark none. For such text the number is an estimate, and a renderer that needs exact alignment measures the values.

A core reader that does not know the extension reports `column-unknown-attribute` (WARN) and reads the file as usual.
