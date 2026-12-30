# Extension: links

Status: draft · Text Tables 1 extension

Values that open a web page: a URL template for a whole column, or a URL for one cell. The values themselves do not change; a link only says where they point. The [rules for extensions](../core.md#extensions) apply.

```
# texttables=1
# table name=orders rows=2 primary-key=id
# column name=id type=long link=https://crm.example.com/orders/{$}
# column name=customer type=string link=https://crm.example.com/clients/{customer_id}
# column name=customer_id type=long
# column name=invoice type=string
# link key=1002 col=invoice https://billing.example.com/inv/A-77
id;customer;customer_id;invoice
1001;Smith, Ann;7;A-76
1002;Lee, Bo;8;A-77
```

## `link=` on a column

`link=` is a URL in which placeholders stand for values of the same record:

| Placeholder | Stands for |
| --- | --- |
| `{$}` | the value of the cell itself |
| `{name}` | the value of another column, named as `col` in a [note](../core.md#notes): the `name` of a `column` line, or else the text of a header cell; with `header=0`, a name or a zero-based position |
| `{{` | the character `{` |

- Values are taken as a reader returns them, after unquoting and [unescaping](../core.md#escapes). Units, `format` and `separator` play no part.
- Each value is percent-encoded as UTF-8, with uppercase hex digits. Only `A`–`Z`, `a`–`z`, `0`–`9`, `-`, `.`, `_` and `~` stay as they are.
- **A template that is one placeholder and nothing else**, such as `link={$}`, takes the value without encoding: the value is the URL.
- If a value it needs is null or empty, the cell has no link.

## `link` on one cell

For a URL that does not follow a pattern: `# link`, the address of the cell, then the URL to the end of the line.

- The address is that of a [note](../core.md#notes): `col`, and either `key` or `row`. For a primary key of several columns, one `key=` for each. Keys starting with `x-` are allowed. A writer **SHOULD** use `key` when the table has a primary key.
- The URL is used as written; braces in it mean nothing.
- The line stands in the table block, also when its cell is far below: in the data it would be `directive-after-data`. In a file without `# table` lines it stands in the file block.
- It replaces the column's `link=` for its cell.
- A tool that rewrites the file treats it like a note with an address: it corrects `row=`, and drops the line only with its cell.

## Safety

A file may come from anyone, and so may its links.

- A tool **MUST NOT** open or fetch a link on its own.
- **Only `http://`, `https://` and `mailto:` URLs are links**, in any case of letters, and only without spaces and control characters. A tool checks the final URL, after the values are put in, and shows the cell without a link when it is something else. So `javascript:` cannot come in through `link={$}`.
- HTML output escapes both the value and the URL. A spreadsheet gets a hyperlink, never a `=HYPERLINK()` formula.

## Codes

| Code | Severity | Verify | When |
| --- | --- | --- | --- |
| `link-invalid` | WARN | FAIL | A template with an unfinished or empty placeholder, or one that names no column. A `# link` line without `col`, with both or neither of `key` and `row`, without a URL, or with a space in it. Once per attribute or line, which is ignored. |
| `link-unresolved` | WARN | — | The address of a `# link` line names nothing, as in `note-unresolved`. The line is kept. |
| `link-duplicate` | WARN | — | A second `# link` line for the same cell: the last wins. |
| `link-unsafe` | — | FAIL | A final URL that is not a link by the rule above. Once per column and once per line. |

Names and addresses are not checked against the data when the table's `reference=` file was not read.
