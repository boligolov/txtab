# Links

An extra: turn the values of a column into links, or put a link on one cell. The values themselves don't change, and a program that doesn't know links skips them. The exact rules: [links](../spec/extensions/links.md).

## A link for every value

```
# column name=id type=long link=https://crm.example.com/orders/{$}
# column name=customer type=string link=https://crm.example.com/clients/{customer_id}
# column name=homepage type=string link={$}
```

`{$}` is the value of the cell, `{customer_id}` the value of another column in the same record. For order 1001 the first line gives `https://crm.example.com/orders/1001`.

With `link={$}` alone, the value itself is the address. An empty cell has no link.

## A link on one cell

```
# table name=orders primary-key=id
# column name=id type=long
# link key=1003 col=invoice https://billing.example.com/inv/A-77
```

For the one that doesn't follow the pattern. The address works as in a [note](notes.md#pointing-at-something), and then comes the URL. Unlike a note, this line always goes above the records.

## Links from someone else

A file from someone else may contain any link. So programs don't open links on their own, and show only web addresses (`http`, `https`) and `mailto` as links. Anything else stays plain text.
