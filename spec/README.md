# Text Tables 0.1 — specification (normative)

The normative specification for people building Text Tables tools: parsers, writers, validators. It uses RFC 2119 keywords (**MUST** / **SHOULD** / **MAY**), pins parser behaviour and defines the error-code registry. The [guide](../guide/README.md) is the readable tour; this directory wins when the two differ.

Status: draft. Decisions behind each rule are in [../decisions/](../decisions/README.md).

| Topic | Document |
| --- | --- |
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
