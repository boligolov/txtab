# Extensions

Optional additions to the [core](../core.md) of Text Tables 1. The rules they follow are in the core, under [Extensions](../core.md#extensions): an extension never makes a reader reject a file, and never changes the data or what a core line means.

| Extension | Adds |
| --- | --- |
| [Constraints](constraints.md) | `min`, `max`, `len-min`, `len-max`, `pattern` on columns |
| [Formats](formats.md) | `parse-as`, `format`, `decimal-mark`, `group-mark`, `separator`, `example` on columns |
| [Analytics](analytics.md) | `role`, `agg`, `order` on columns; `agg-*` lines |
| [Sizes](sizes.md) | `max-value-length` on columns; `columns`, `data-size` on tables |

They are also available as data: [extensions.json](../extensions.json), with its structure in [extensions.schema.json](../extensions.schema.json).

Not rewritten for Text Tables 1 yet: [links](../0.1/notes.md#link-on-column), [charts](../0.1/charts.md) and [archives](../0.1/archive.md).
