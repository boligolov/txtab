#!/usr/bin/env python3
"""Deterministic generator for the .txtab.zip files of fixtures/extensions/archive (Text Tables 1).

Run from fixtures/:  python3 generate/make_extension_archives.py
The sources are below. Same input, same bytes: fixed timestamps, fixed attributes, entries in the order given.
"""
import io
import os
import pathlib
import struct
import zipfile

OUT = pathlib.Path(__file__).resolve().parent.parent / "extensions" / "archive"
FLAG = "# meta-comment-truncated\n"

ORDERS = "# table name=orders reference=orders/ storage=columns rows=3 primary-key=id\n# column name=id type=long\n# column name=amount type=decimal unit=USD\n"
COLS = {"orders/00-id.col": "1\n2\n3\n", "orders/01-amount.col": "500.00\n\n75.50\n"}
SMALL = "# texttables=1\n# meta-source generator\n# table name=t rows=1\n# column name=id type=int\n"
CSV = "# texttables=1\n# table name=clients reference=clients.csv delim=comma rows=2\n# column name=id type=long\n"
CLIENTS = "id,name\n7,Ann\n8,Bob\n"

PAGE = """# texttables=1 tables=3
# meta-source warehouse snapshot
# table name=orders reference=orders/ storage=columns rows=2 primary-key=id
# column name=id type=long
# column name=customer_id type=long references=customers
# column name=amount type=decimal unit=USD
# table name=customers reference=customers.csv delim=comma rows=2 primary-key=id
# column name=id type=long
# table name=currencies rows=1
"""

WIDE_HEAD = "# texttables=1 tables=2\n"
WIDE_META = "# meta-comment wide export\n"
WIDE_TABLE = "# table name=wide rows=1\n"
WIDE_COLUMNS = "".join(f'# column name=c{i:04} type=decimal unit=EUR description="{"x" * 60}"\n' for i in range(500))
WIDE_NOTES = "".join(f"# note col=c{i:04} {'n' * 80}\n" for i in range(300))
WIDE_DATA = ";".join(f"c{i:04}" for i in range(500)) + "\n" + ";".join("1" for _ in range(500)) + "\n"
SMALL_TABLE = "# table name=small rows=1\n"
WIDE = WIDE_HEAD + WIDE_META + WIDE_TABLE + WIDE_COLUMNS + WIDE_NOTES + WIDE_DATA + SMALL_TABLE + "# column name=id type=int\n# note col=id Left out with the other notes\nid\n1\n"
WIDE_COMMENT = WIDE_HEAD + FLAG + WIDE_META + WIDE_TABLE + WIDE_COLUMNS + SMALL_TABLE + "# column name=id type=int\n"

# name: (entries, comment, options). The main file is called MAIN here and gets the name of the archive.
MAIN = "MAIN"
ARCHIVES = {
    "001_page_example": ({MAIN: PAGE + "code\nUSD\n", "orders/00-id.col": "1\n2\n", "orders/01-customer_id.col": "7\n8\n",
                          "orders/02-amount.col": "500.00\n75.50\n", "customers.csv": CLIENTS}, PAGE, {}),
    "002_other_main_name": ({"sales.txtab": SMALL + "id\n1\n"}, "", {}),
    "003_attachments": ({MAIN: SMALL + "id\n1\n", "README.txt": "hello\n", "other.txtab": "# texttables=1\nx\n"}, "", {}),
    "004_stored_zip64": ({MAIN: CSV, "clients.csv": CLIENTS}, CSV, {"method": zipfile.ZIP_STORED, "zip64": True}),
    "005_not_a_zip": (None, "", {"raw": b"# texttables=1\nid\n1\n"}),
    "006_main_not_first": ({"clients.csv": CLIENTS, MAIN: CSV}, "", {}),
    "007_main_in_directory": ({"data/sales.txtab": CSV, "data/clients.csv": CLIENTS}, "", {}),
    "008_main_encrypted": ({MAIN: SMALL + "id\n1\n"}, "", {"flags": {0: 1}}),
    "009_main_unknown_method": ({MAIN: SMALL + "id\n1\n"}, "", {"methods": {0: 99}}),
    "010_entry_missing": ({MAIN: CSV}, "", {}),
    "011_entry_encrypted": ({MAIN: CSV, "clients.csv": CLIENTS}, "", {"flags": {1: 1}}),
    "012_path_resolved": ({MAIN: CSV.replace("reference=clients.csv", "reference=a/../data/./clients.csv"), "data/clients.csv": CLIENTS}, "", {}),
    "013_path_leaves_archive": ({MAIN: CSV.replace("reference=clients.csv", "reference=../clients.csv")}, "", {}),
    "014_comment_leaves_out_data": ({MAIN: "# texttables=1\n# -- by hand\n\n" + SMALL.split("\n", 1)[1].replace("rows=1", "rows=2")
                                     + "id\n1\n# note Checked\n2\n"}, SMALL.replace("rows=1", "rows=2"), {}),
    "015_comment_truncated": ({MAIN: WIDE}, WIDE_COMMENT, {}),
    "016_comment_truncated_lacks_table": ({MAIN: WIDE}, WIDE_COMMENT.replace(SMALL_TABLE, ""), {}),
    "017_comment_differs": ({MAIN: SMALL + "id\n1\n"}, SMALL.replace("rows=1", "rows=9"), {}),
    "018_comment_shorter_without_flag": ({MAIN: SMALL + "id\n1\n"}, SMALL.replace("# meta-source generator\n", ""), {}),
    "019_comment_not_utf8": ({MAIN: SMALL + "id\n1\n"}, SMALL.encode() + b"\xff\n", {}),
    "020_comment_of_somebody": ({MAIN: SMALL + "id\n1\n"}, "exported by the night job", {}),
    "021_columns_in_archive": ({MAIN: "# texttables=1\n" + ORDERS, **COLS}, "# texttables=1\n" + ORDERS, {}),
}


def write(name, entries, comment, opt):
    path = OUT / f"{name}.txtab.zip"
    if "raw" in opt:
        path.write_bytes(opt["raw"])
        return
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for n, text in entries.items():
            info = zipfile.ZipInfo(name + ".txtab" if n == MAIN else n, (1980, 1, 1, 0, 0, 0))
            info.compress_type, info.external_attr, info.create_system = opt.get("method", zipfile.ZIP_DEFLATED), 0o644 << 16, 3
            with z.open(info, "w", force_zip64=opt.get("zip64", False)) as f:
                f.write(text.encode("utf-8"))
        z.comment = comment if isinstance(comment, bytes) else comment.encode("utf-8")
        offsets = [(i.header_offset, i.filename) for i in z.infolist()]
    b = bytearray(buf.getvalue())
    central = struct.unpack_from("<I", b, b.rfind(b"PK\x05\x06") + 16)[0]
    for i, (local, _) in enumerate(offsets):  # defects no ZIP library writes
        if i in opt.get("flags", {}):
            for at in (local + 6, central + 8):
                struct.pack_into("<H", b, at, struct.unpack_from("<H", b, at)[0] | opt["flags"][i])
        if i in opt.get("methods", {}):
            for at in (local + 8, central + 10):
                struct.pack_into("<H", b, at, opt["methods"][i])
        n, extra, note = struct.unpack_from("<HHH", b, central + 28)
        central += 46 + n + extra + note
    path.write_bytes(bytes(b))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, spec in ARCHIVES.items():
        write(name, *spec)
    print(f"extensions/archive: {len(ARCHIVES)} archives")
