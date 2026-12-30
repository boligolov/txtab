# Extension: analytics

Status: draft · Text Tables 1 extension

What a column is for in analysis, and numbers computed over the whole table. A program, or a model that sees only part of the rows, can use them instead of guessing. The [rules for extensions](../core.md#extensions) apply.

```
# texttables=1
# table name=orders rows=3
# column name=id type=long role=id order=asc
# column name=region type=string role=dimension
# column name=amount type=decimal unit=USD role=measure agg=sum
# agg-count-nonnull 3;3;2
# agg-sum ;;1050.50
id;region;amount
1;north;500.00
2;south;550.50
3;south;
```

## Attributes

| Attribute | Value | Meaning |
| --- | --- | --- |
| `role` | `id`, `dimension`, `measure`, `time` | What the column is for, see below |
| `agg` | `sum`, `avg`, `min`, `max`, `none` | How values of a `measure` are combined |
| `order` | `asc`, `desc` | The records are sorted by this column |

| `role` | Meaning | Typical use |
| --- | --- | --- |
| `id` | Identifies a record or a thing; not for arithmetic | count, join |
| `dimension` | A category | group, filter |
| `measure` | A numeric fact | combine as `agg` says |
| `time` | The time axis | group by period, trend |

| `agg` | Meant for |
| --- | --- |
| `sum` | Values that add up: revenue, quantity |
| `avg` | Values that do not add up over time: balance, price, temperature |
| `min`, `max` | Values where only the extreme counts |
| `none` | Values that cannot be combined: ratios, percentages, ratings |

- A measure without `agg` does not say how it combines; a consumer **SHOULD NOT** assume `sum`. `agg` on a column with another `role`, or with none, is ignored.
- `order=asc`: no value is less than the one before it; `desc`: none is greater. Numbers, dates and times compare in their type (or [`parse-as`](formats.md#parse-as) type), everything else as text by code points. Nulls are skipped.

## Aggregates

```
# agg-sum ;;1050.50
```

`# agg-<name>` in a table block (in a file without `# table` lines, the file block) gives one number per column. The payload is a record in the table's own dialect, with the values in the order of the columns in the data. An empty value says nothing; values missing at the end are empty.

| Keyword | For | Meaning |
| --- | --- | --- |
| `agg-count-nonnull` | any column | Number of values that are not null |
| `agg-count-null` | any column | Number of nulls |
| `agg-count-distinct` | any column | Number of different values that are not null, compared as text |
| `agg-sum` | numbers | Sum |
| `agg-avg` | numbers | Arithmetic mean |
| `agg-min`, `agg-max` | numbers, dates, times, datetimes | Smallest and largest value |

- Nulls count only in `agg-count-null`. `NaN` is skipped by `sum`, `min`, `max` and `order`. Results are in the core notation of the type, whatever the notation of the column.
- **Aggregates are claims about all records of the table**, also of a `reference=` file. A reader that saw only some of the records trusts them over what it computes itself.
- A tool that changes the records recomputes the aggregates or drops them. Dropping some records and keeping the old aggregates is not allowed.
- Money in several currencies (`unit=@<column>`) has no `agg-sum`, `agg-avg`, `agg-min` or `agg-max`.
- The length of the longest value is [`max-value-length`](sizes.md#max-value-length).

## Codes

| Code | Severity | Verify | When |
| --- | --- | --- | --- |
| `analytics-invalid` | WARN | FAIL | An attribute value outside the table above, once per attribute; an `agg-*` line that cannot be split into fields, has more values than the data has columns, or has a value that is not a number or date where one belongs, or stands under a column the aggregate is not for, once per line. The attribute or the line is ignored. |
| `agg-unknown` | WARN | — | An `agg-<name>` that is not in the table. Ignored and preserved. |
| `agg-duplicate` | WARN | — | The same `agg-<name>` twice in a table: the last wins. |
| `agg-misplaced` | WARN | — | `agg-*` before the first `# table` line. Ignored. |
| `agg-mismatch` | — | FAIL | A count, `agg-min` or `agg-max`, or an `agg-sum` over `int`, `long` or `decimal`, differs from the data. Once per line. `agg-avg` and sums over `float` and `double` are not checked: they depend on rounding. |
| `order-mismatch` | — | FAIL | The records are not in the order that `order=` says. Once per column. |
