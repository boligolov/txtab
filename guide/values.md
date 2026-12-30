# Allowed values and other notations

These are extras: a program that doesn't know these keys skips them, and none of them changes the data. They are for checking a file, and for describing exports that someone else formatted.

## Allowed values

```
# column name=status type=string enum="new|in progress|done" required=1
# column name=amount type=decimal min=0
# column name=country type=string pattern="[A-Z]{2}"
```

| Key | Meaning |
| --- | --- |
| `required=1` | Never empty |
| `unique=1` | No value repeats |
| `enum` | The only values allowed, separated by `\|` |
| `min`, `max` | Bounds for numbers and dates |
| `len-min`, `len-max` | Bounds for the length of a text |
| `pattern` | A regular expression for the whole value |
| `default` | What a database puts in when there is no value; never filled in when reading |

A value that breaks a rule doesn't make the file unreadable. A program that checks files reports it. The exact rules: [constraints](../spec/constraints.md).

## Other notations

Dates and numbers in a Text Tables file are written as `2026-12-31` and `1234.56`. For an export that writes them differently, keep `type=string` and say how to read the text:

```
# column name=day type=string parse-as=date format=dd.MM.yyyy
# column name=amount type=string parse-as=decimal decimal-mark="," group-mark=" "
# column name=tags type=string separator="|"
```

Now `31.12.2026` is a date, `1 234,56` is a number, and `new|urgent` is two values.

Why not `type=decimal`? Because a program that doesn't know `group-mark` would read `1.234`, meant as one thousand two hundred thirty-four, as a fraction, without a word. With `type=string` it gets a text.

The tokens for dates and the exact rules: [formats](../spec/formats.md).

## Sizes

`max-value-length=` on a column is the length of its longest value, so a program can set column widths before it reads the data. `columns=` and `data-size=` on a table say how many columns it has and roughly how many bytes it takes. More: [sizes](../spec/sizes.md).
