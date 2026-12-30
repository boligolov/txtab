# Links

> **Still the 0.1 syntax.** This page has not been rewritten for Text Tables 1 yet, and its details may change.

Turn the values of a column into links, or put a link on one cell. The values themselves don't change.

## `link=` on a column

```
# column name=order_id type=long role=id link="https://crm.example.com/orders/{$}"
# column name=customer type=string link="https://crm.example.com/c/{customer_id}"
# column name=homepage type=string link="{$}"
```

Every value becomes a link. `{$}` is the cell's own value, `{name}` another column's value in the same row. The cell still shows its value; the link only says where it points.

## `link` on one cell

```
# link key=1003 col=invoice href="https://billing.example.com/inv/A-77"
```

For the one-off link that doesn't follow the column's pattern.

## Safety

Links from someone else's file are untrusted. Tools never open them on their own, and only `http`, `https` and `mailto` links are shown as links — after the template is filled in, so a value like `javascript:…` can't sneak through `link="{$}"`.
