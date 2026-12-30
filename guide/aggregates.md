# Totals and roles

An extra: a program that doesn't know these lines and keys skips them. The exact rules: [analytics](../spec/extensions/analytics.md).

## Totals

```
# texttables=1
# table name=orders rows=3
# column name=amount type=decimal unit=USD
# agg-count-nonnull 3;3;2
# agg-sum ;;1050.50
id;region;amount
1;north;500.00
2;south;550.50
3;south;
```

An `# agg-` line holds one value for each column, in the order of the columns. Here `amount` has 2 values, and they add up to 1050.50. An empty place says nothing.

The totals are for all the records. Someone who sees only the first fifty rows, in a preview or in a chat with a model, still has the right sum.

| Line | For |
| --- | --- |
| `agg-count-nonnull`, `agg-count-null`, `agg-count-distinct` | any column |
| `agg-sum`, `agg-avg` | numbers |
| `agg-min`, `agg-max` | numbers and dates |

A program that changes the records recomputes the totals or drops them. Money in different currencies has no total: leave the place empty.

## What a column is for

```
# column name=order_id type=long role=id
# column name=region type=string role=dimension
# column name=amount type=decimal role=measure agg=sum
# column name=balance type=decimal role=measure agg=avg
# column name=placed type=date role=time
```

| `role` | What you do with it |
| --- | --- |
| `id` | count it, join on it, never add it up |
| `dimension` | group and filter by it |
| `measure` | combine it as `agg` says |
| `time` | follow it over time |

`agg` says how a measure combines: `sum` for revenue, `avg` for a balance, `min` or `max` for extremes, `none` for ratios and percentages. Without `agg`, don't assume a sum.

`order=asc` or `order=desc` says that the records are sorted by this column.
