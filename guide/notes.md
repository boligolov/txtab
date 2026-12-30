# Comments and notes

There are two kinds of remarks.

```
# -- made by the nightly export, don't edit by hand
# note November snapshot; refunds are processed separately
```

- `# --` is a **comment**: a remark about the text of the file. It is for whoever opens the file, and stays next to the line it was written for.
- `# note` is a **note**: a remark about the data. A program knows what it is about, can show it next to that cell, and moves it with the record when it sorts the table.

Both survive when a program saves the file. Ask yourself what the remark is about: the file as a text, or the data in it.

## Writing a note

Write `# note` and then the text: no quotes, no escaping, to the end of the line. Where the note stands says what it is about:

```
# texttables=1
# note November snapshot
# table name=orders primary-key=id
# note Test orders are excluded
# column name=id type=long
id;status;amount
1001;completed;500.00
# note Paid twice, refund pending
1002;pending;99.00
```

| Where | It is about |
| --- | --- |
| Above the first `# table` line | the file |
| Below a `# table` line, before the records | that table |
| Under a record | that record |

## Pointing at something

To be more exact, put an address before the text:

```
# note col=amount Without VAT
# note key=1002 Customer asked to delay the shipment
# note key=1002 col=status author=ann Awaiting payment confirmation
```

| Key | Points at |
| --- | --- |
| `col=` | a column, by its name |
| `key=` | a record, by its primary key |
| `row=` | a record, by its number, counting from zero |

`col=` alone is about the column. With a record it is about one cell. Under a record, `col=` is enough: `# note col=amount Converted by hand` is about the amount right above it.

Prefer `key=` to `row=`. It finds the record after the table is sorted or filtered, while a number is right only until the order changes. It needs a [`primary-key`](tables.md#keys) on the `# table` line.

You can also say who and when: `author=ann created=2026-11-03`.

## Good to know

- **A note can't break a file.** If its address leads nowhere, a program warns and keeps the note.
- If your text itself starts like an address, put `--` before it: `# note -- key=value pairs are not supported`.
- Several notes can be about the same thing. They keep their order.
- One note is one line. For a longer text write several in a row: they are read as paragraphs.
- A few tools can only skip a fixed number of lines at the top of a file. For them, keep notes above the data and use `key=`. See [Open it in your tools](tools.md).
- A status that every record has is a column. Notes are for the exceptions.

## Notes on a file you can't change

Notes also work for a CSV that lies next to the `.txtab` file. The CSV stays untouched, and your remarks go into the file that describes it:

```
# texttables=1
# table name=orders reference=orders.csv delim=comma primary-key=id
# column name=id type=long
# note key=1042 col=amount Differs from the invoice, ask the vendor
```

More about this: [Tables](tables.md#data-in-a-file-next-to-it).
