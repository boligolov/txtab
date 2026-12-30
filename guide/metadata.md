# Metadata

```
# meta-source sales_db.orders
# meta-grain one row per order
# meta-as-of 2026-11-01
```

`# meta-` and a key, then free text. Above the first `# table` line it is about the file, below one about that table.

| Line | What it says |
| --- | --- |
| `meta-source` | Where the data came from |
| `meta-comment` | What the dataset is |
| `meta-grain` | What one row is |
| `meta-as-of` | The moment the data describes |
| `meta-exported`, `meta-created` | When it was exported, when the file was written |
| `meta-author`, `meta-license`, `meta-tool`, `meta-tags` | Who, under which license, with what, about what |

You can use any other key: `# meta-project q4-review`.

Two of these prevent most mistakes:

- **`meta-grain`.** "One row per order" and "one row per order line" give very different sums.
- **`meta-as-of`.** Balances of 31 October exported on 3 November are still balances of 31 October.

Use metadata for facts that a program may look up, and a [note](notes.md) for a remark.
