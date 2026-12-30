# Text Tables 1 — specification

The exact rules, for people who build tools: readers, writers, validators. The [guide](../guide/README.md) is the readable tour; the specification wins where the two differ. **MUST**, **SHOULD** and **MAY** are used as in RFC 2119.

Status: draft.

## Core

What every reader implements, on one page.

| Document | What it is |
| --- | --- |
| [Core](core.md) | The file, tables, columns and types, keys, notes, SQL, metadata, error codes |
| [core.json](core.json) | The same as data; its structure: [core.schema.json](core.schema.json) |

## Extensions

Optional. A reader that does not know them reads the file all the same. [How extensions work](extensions/README.md).

| Document | Adds |
| --- | --- |
| [Constraints](extensions/constraints.md) | Bounds, lengths, patterns |
| [Formats](extensions/formats.md) | `31.12.2026`, `1 234,56`, several values in one field |
| [Analytics](extensions/analytics.md) | Roles of columns, totals, order |
| [Sizes](extensions/sizes.md) | Sizes for programs that show tables |
| [Links](extensions/links.md) | Values that open a web page |
| [Archives](extensions/archive.md) | A file and its data in one ZIP, tables stored by column |
| [extensions.json](extensions.json) | All of them as data; its structure: [extensions.schema.json](extensions.schema.json) |

## For tools

| Document | What it is |
| --- | --- |
| [Create a table](ddl.md) | From a description to `CREATE TABLE` in eight databases |
| [ddl.json](ddl.json) | The rules as data; their structure: [ddl.schema.json](ddl.schema.json) |

## Static addresses

The data files and their schemas are published with every change of the specification, and their addresses stay the same. Download them instead of keeping copies:

| Data | Schema |
| --- | --- |
| <https://texttables.dev/spec/core.json> | <https://texttables.dev/spec/core.schema.json> |
| <https://texttables.dev/spec/extensions.json> | <https://texttables.dev/spec/extensions.schema.json> |
| <https://texttables.dev/spec/ddl.json> | <https://texttables.dev/spec/ddl.schema.json> |

## Previous version

[Text Tables 0.1](0.1/README.md): the previous version, which the library for Go and the agent skill still read and write.
