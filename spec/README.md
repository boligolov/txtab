# Text Tables 0.1 — specification (normative)

The normative specification for people building Text Tables tools: parsers, writers, validators. It uses RFC 2119 keywords (**MUST** / **SHOULD** / **MAY**), pins parser behaviour and defines the error-code registry. The [guide](../guide/README.md) is the readable tour; this directory wins when the two differ.

Status: draft.

**Text Tables 1 is being reshaped into a small core plus optional extensions.** The core is [core.md](core.md). The pages below are still the 0.1 text; where they conflict with the core (prefix, encoding, `rows=`, quoting), the core wins. They will become extension pages.

| Topic | Document |
| --- | --- |
| Core (draft, Text Tables 1): tables, columns, notes, SQL | [core.md](core.md) |
| Core as data, for programs | [core.json](core.json), its structure: [core.schema.json](core.schema.json) |
| From a description to `CREATE TABLE` (draft, Text Tables 1) | [ddl.md](ddl.md), as data: [ddl.json](ddl.json), its structure: [ddl.schema.json](ddl.schema.json) |
| Extension: constraints (draft, Text Tables 1) | [constraints.md](constraints.md) |
| Extension: formats (draft, Text Tables 1) | [formats.md](formats.md) |
| Extension: analytics (draft, Text Tables 1) | [analytics.md](analytics.md) |
| Extension: sizes (draft, Text Tables 1) | [sizes.md](sizes.md) |
| These extensions as data | [extensions.json](extensions.json), its structure: [extensions.schema.json](extensions.schema.json) |
| Introduction, conformance | [introduction.md](introduction.md) |
| File structure and reading | [file-structure.md](file-structure.md) |
| First line | [first-line.md](first-line.md) |
| System lines and keywords | [lines.md](lines.md) |
| Tables (`table`) | [tables.md](tables.md) |
| Metadata (`meta-*`) | [metadata.md](metadata.md) |
| Columns (`column`) | [columns.md](columns.md) |
| Aggregates (`agg-*`) | [aggregates.md](aggregates.md) |
| SQL (`sql-*`) | [sql.md](sql.md) |
| Notes and links (`note`, `link`, `link=`) | [notes.md](notes.md) |
| Charts (`chart`) | [charts.md](charts.md) |
| Archive (`.txtab.zip`) and column storage | [archive.md](archive.md) |
| Error codes | [errors.md](errors.md) |
| Full example | [example.md](example.md) |
