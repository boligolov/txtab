# Test fixtures

The shared corpus that drives every implementation's tests. Defined once, here; implementation-agnostic.

| Suite | For | What |
| --- | --- | --- |
| [`core/`](core/README.md) | every reader | The conformance suite of the Text Tables 1 [core](../spec/core.md) |
| [`extensions/`](extensions/README.md) | readers that know an extension | One directory for each of the [extensions](../spec/extensions/README.md) |
| [`sql/`](sql/README.md) | libraries that write SQL | The SQL for each database |
| [`write/`](write/README.md) | libraries that write files | New files, and files before and after a change |

`generate/` has the scripts that check the suites and make their generated parts.

## Purpose

- **Parity.** Implementations **MUST** agree on every fixture's outcome. A divergence is a bug in one of them or a gap in the spec; both get fixed.
- **Spec coverage.** Every normative rule has at least one fixture.
- **Regression net.** Fixtures are stable. Once added they are never deleted, only superseded.

Implementations **MUST NOT** copy fixtures; they read this tree (submodule, symlink or path).

## Naming

- `NNN_<slug>.txtab`; `NNN` is a zero-padded serial **per directory**, never reused; `<slug>` is short snake_case.
- A fixture may have companion files: every file or directory in the same directory whose name starts with `NNN_<slug>.` belongs to it, such as `031_reference.orders.csv` with `031_reference.txtab`.
- Byte-exact inputs (BOMs, UTF-16, invalid bytes, CRLF) are committed as bytes; `.gitattributes` marks `fixtures/**` as `-text`.

An obsolete fixture gets `superseded_by:` in the manifest; the file stays.

## Manifests

Each suite has a manifest, `fixtures.yaml`, with the expected outcome of every fixture. It is the source of truth: runners walk it, not the directory. It is a stream of two YAML documents: `{error_kinds: [...]}`, the list of codes, then the list of entries. The fields are described in the README of the suite.

`fixtures.json` is its mirror for runners without a YAML parser, written by `generate/manifest_json.py`. Run it after every change of a manifest.

Expectations are deliberately light: enough to catch silent mis-parsing, not full output comparison.

## Rules

- **Fixtures are spec.** A fixture's expectation is normative. If implementations disagree, the spec decides; if the spec doesn't, the spec and the manifest are updated together.
- **Negative fixtures name their code.** `parse: fail` without `error_kind` is not allowed.
- **Smallest viable size; one concern per fixture.**
- **Deterministic generation**: fixed timestamps and a stable order of entries in archives.
- **No secrets, no real personal data.**

## Implementations

The libraries for [Python](https://github.com/boligolov/txtab-python), [Rust](https://github.com/boligolov/txtab-rust), [TypeScript](https://github.com/boligolov/txtab-typescript), [Go](https://github.com/boligolov/txtab-golang) and [R](https://github.com/boligolov/txtab-r) run all four suites. They find the fixtures in `../texttables` (sibling checkouts) or in `$TXTAB_SPEC`.
