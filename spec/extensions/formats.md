# Extension: formats

Status: draft · Text Tables 1 extension

Dates and numbers that are not written in ISO notation, and several values in one field. For describing exports as they are; a file written from scratch uses the core notation and needs none of this. The [rules for extensions](../core.md#extensions) apply.

```
# texttables=1
# table name=sales reference=sales.csv delim=semicolon
# column name=day type=string parse-as=date format=dd.MM.yyyy
# column name=amount type=string parse-as=decimal decimal-mark="," group-mark=" " unit=EUR
# column name=tags type=string separator="|"
```

with `sales.csv`:

```
day;amount;tags
31.12.2026;1 234,56;new|urgent
```

## `parse-as`

`parse-as=` names the type that the text can be read as: `byte`, `short`, `int`, `long`, `decimal`, `float`, `double`, `date`, `time`, `datetime` or `datetimetz`. No sizes, no arrays.

- The column's `type` stays `string` (or is left out), because that is what a reader without this extension gets. With `type=decimal` such a reader would take `1.234`, meant as one thousand two hundred thirty-four, for a fraction, without a warning.
- A reader returns the text as written, as always. The parsed value is something it offers in addition.
- Nulls are decided before parsing, on the text. An empty value is not parsed: it is no mismatch, and bounds, patterns and `order` skip it like a null.
- `parse-as` alone, without the attributes below, says that the text is in the core notation of that type.

## Numbers

| Attribute | Value | Default | Meaning |
| --- | --- | --- | --- |
| `decimal-mark` | one character | `.` | Separates the fraction. Not for whole numbers. |
| `group-mark` | one character | none | Separates groups of digits. A reader drops it between two digits before the decimal mark, wherever it stands: `1,234,567` and `12,34,567`. |

- The two differ, and neither is a digit, a letter, `+` or `-`.
- `group-mark=" "` also matches the no-break spaces U+00A0 and U+202F, which spreadsheets write.
- Signs, currency symbols and percent signs are not described: `$5` and `15%` stay `string`.

## Dates and times

`format=` is **MUST** for a `parse-as` of `date`, `time`, `datetime` or `datetimetz` that is not in ISO notation. It is a text in which these tokens stand for parts of the date:

| Token | Meaning | Written as |
| --- | --- | --- |
| `yyyy` | Year | 4 digits |
| `yy` | Year | 2 digits: `70`–`99` are 1970–1999, `00`–`69` are 2000–2069 |
| `MM`, `M` | Month | 2 digits; 1 or 2 digits |
| `dd`, `d` | Day | 2 digits; 1 or 2 digits |
| `HH`, `H` | Hour, 0–23 | 2 digits; 1 or 2 digits |
| `hh`, `h` | Hour, 1–12, with `a` | 2 digits; 1 or 2 digits |
| `mm` | Minute | 2 digits |
| `ss` | Second | 2 digits |
| `SSS` | Milliseconds | 3 digits |
| `a` | `AM` or `PM`, in any case | |
| `XXX` | UTC offset | `Z`, `+02:00` |

- Other letters are not allowed outside quotes: `'` starts and ends literal text, `''` is one quote. Every other character stands for itself: `format="dd.MM.yyyy HH:mm"`, `format="yyyy-MM-dd'T'HH:mm"`.
- Each part appears once. A `date` has year, month and day; a `time` has the hour and `mm`; a `datetime` has all five; a `datetimetz` has all five and `XXX`, which the others never have. `a` goes with `hh` or `h`, never with `HH` or `H`.
- A one-letter number (`M`, `d`, `H`, `h`) is not directly followed by another number.
- Month and weekday names are not supported; such columns stay `string`.

## `separator`

`separator=` is a text that divides a field into parts: with `separator="|"`, `new|urgent` is `new` and `urgent`. Parts are not trimmed, and an empty part is an empty text. `parse-as` then applies to each part. The column's `type` is `string` or left out here too.

## `example`

`example=` is one example value, written as in the data. It **MUST** be made up: a tool **MUST NOT** copy a value from the data, because descriptions travel further than data and would leak it.

## Codes

| Code | Severity | Verify | When |
| --- | --- | --- | --- |
| `format-invalid` | WARN | FAIL | The description makes no sense: a value outside the tables above, a mark or `format` that does not belong to the `parse-as` type or stands without `parse-as`, `parse-as` or `separator` on a column whose `type` is not `string`. Once per column; all its attributes from this page except `example` are ignored. |
| `format-mismatch` | — | FAIL | A value that is not null cannot be read as described, or is not a real date. Once per column. |
