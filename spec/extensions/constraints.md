# Extension: constraints

Status: draft · Text Tables 1 extension

Bounds, lengths and patterns: what values a column may hold, beyond the [`required`, `unique` and `enum`](../core.md#constraints) of the core. The [rules for extensions](../core.md#extensions) apply: a constraint never makes a reader reject a file or change a value.

```
# texttables=1
# column name=amount type=decimal(12,2) min=0
# column name=country type=string pattern="[A-Z]{2}"
id;amount;country
1;500.00;DE
2;;FR
```

## Attributes

| Attribute | Value | Meaning |
| --- | --- | --- |
| `min`, `max` | a value of the column's type | Bounds, both included, in the type's own notation: `min=2026-01-01`. For numbers, dates, times and datetimes. |
| `len-min`, `len-max` | non-negative integer | Bounds of the length in characters, counted as in [`max-value-length`](sizes.md#max-value-length) |
| `pattern` | regular expression | Matches the whole value. Only syntax common to ECMAScript, RE2, PCRE and Python: no lookaround, no backreferences. |

## Rules

- A null satisfies every constraint.
- `min` and `max` compare in the column's type, or its [`parse-as`](formats.md#parse-as) type. A value that cannot be read in that type breaks the bound. So does `NaN`, and a bound is never `NaN`.
- With [`separator`](formats.md#separator), they apply to each part; the constraints of the core apply to the whole value.
- Constraints limit the data; [`max-value-length`](sizes.md#max-value-length) and the [aggregates](analytics.md#aggregates) describe it. `codelist` in the core names a list that is kept elsewhere; `enum` is the list.
- A tool that [creates a table](../ddl.md) in a database turns the bounds and lengths into a `CHECK` where the database can do it, and says where it cannot.

## Codes

| Code | Severity | Verify | When |
| --- | --- | --- | --- |
| `constraint-invalid` | WARN | FAIL | The constraint itself makes no sense and is ignored: a value outside the table above, `min` greater than `max`, `len-min` greater than `len-max`, a bound on a type without order, a pattern that does not compile. Once per attribute; for a pair, on the second of the two in the table. |

A value that breaks a constraint is `constraint-violation`, a code of the [core](../core.md#conformance), once per column and attribute.
