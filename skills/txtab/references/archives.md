# `.txtab.zip` and tables stored by column

## Layout

```
sales.txtab.zip
├── sales.txtab          ← main file: always the first entry
├── orders/              ← a table with storage=columns
│   ├── 00-id.col
│   └── 01-amount.col
└── customers.csv        ← a table with reference=customers.csv
```

The main file is an ordinary `.txtab`; `reference=` names entries of the archive.

## Look without unpacking

```sh
unzip -z sales.txtab.zip                     # the comment: the main file without its data
unzip -Z1 sales.txtab.zip | head -1          # name of the main file
unzip -p sales.txtab.zip sales.txtab | head  # the main file
```

- The comment is optional and only a copy: the main file wins. With `# meta-comment-truncated` right after line 1 some lines were left out; read the main file for them.
- `data-size=` on a `table` is the approximate size of its data in bytes.

## Column files

```
# table name=orders reference=orders/ storage=columns rows=3 section-size=10000
```

- One file per column, `<index>-<name>.col`, one value per line in the order of the records. An empty line is an empty value. No quoting, no header row; `null=` and `encoding=` apply.
- With `section-size=N` a column is a directory `<index>-<name>/` of files named after their first record: record `n` is in the file that starts at `n − n mod N`.

```python
import pandas as pd, pathlib
d = pathlib.Path("/tmp/s/orders")
def values(p):
    lines = p.read_bytes().decode("utf-8").split("\n")   # not splitlines(): it also splits at other characters
    return [v.removesuffix("\r") for v in (lines[:-1] if lines[-1] == "" else lines)]
df = pd.DataFrame({p.stem.split("-", 1)[1]: values(p) for p in sorted(d.glob("*.col"))})
```

Read only the columns you need: that is what they are for.

## Writing

- The main file first, named after the archive. Methods: stored or Deflate.
- Put the description in the ZIP comment (at most 65,535 bytes): the main file without data, comments and empty lines. Not in an encrypted archive: the comment is open to everyone.
- An archive may come from anyone. Check names before unpacking (`../../x`), and limit the unpacked size.
