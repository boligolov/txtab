# Extension: constraints

Status: draft · Text Tables 1 extension

What values a column may hold. The [rules for extensions](core.md#extensions) apply: a constraint never makes a reader reject a file or change a value.

```
# texttables=1
# column name=id type=long required=1 unique=1
# column name=status type=string enum="new|in progress|done"
# column name=amount type=decimal min=0
# column name=country type=string pattern="[A-Z]{2}" default=DE
id;status;amount;country
1;new;500.00;DE
2;in progress;;FR
```

## Attributes

| Attribute | Value | Meaning |
| --- | --- | --- |
| `required` | `1`, `0` | `1`: no value is null |
| `unique` | `1`, `0` | `1`: no two values are equal. Nulls are not compared. |
| `enum` | values separated by `\|` | The only values allowed. A value that contains `\|` cannot be listed. |
| `min`, `max` | a value of the column's type | Bounds, both included, in the type's own notation: `min=2026-01-01`. For numbers, dates, times and datetimes. |
| `len-min`, `len-max` | non-negative integer | Bounds of the length in characters, counted as in [`max-value-length`](sizes.md#max-value-length) |
| `pattern` | regular expression | Matches the whole value. Only syntax common to ECMAScript, RE2, PCRE and Python: no lookaround, no backreferences. |
| `default` | text | The value a database puts in when none is given. A reader **MUST NOT** put it in place of a null. |

## Rules

- A null satisfies every constraint except `required=1`.
- `enum` and `unique` compare values as text, exactly, after unquoting and unescaping.
- `min` and `max` compare in the column's type, or its [`parse-as`](formats.md#parse-as) type. A value that cannot be read in that type breaks the bound. Two datetimes of which only one has a UTC offset are not compared.
- With [`separator`](formats.md#separator), `enum`, `min`, `max`, `len-min`, `len-max` and `pattern` apply to each part, `required` and `unique` to the whole value.
- Constraints limit the data; [`max-value-length`](sizes.md#max-value-length) and the [aggregates](analytics.md#aggregates) describe it. `codelist` in the core names a list that is kept elsewhere; `enum` is the list.
- The columns of a `primary-key` are not null and unique together without `required` and `unique`.

## Codes

| Code | Severity | Verify | When |
| --- | --- | --- | --- |
| `constraint-invalid` | WARN | FAIL | The constraint itself makes no sense and is ignored: a value outside the table above, `min` greater than `max`, `len-min` greater than `len-max`, a bound on a type without order, a pattern that does not compile. Once per attribute; for a pair, on the second of the two in the table. |
| `constraint-violation` | — | FAIL | A value breaks a constraint. Once per column and attribute. |
