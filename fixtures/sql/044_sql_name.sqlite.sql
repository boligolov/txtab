create table "order items" (
  "Item No" integer primary key autoincrement,
  "Unit Price" numeric(12,2) check ("Unit Price" >= 0),
  "Status" varchar(10) check ("Status" in ('new', 'done')),
  "Part Of" integer,
  "product" integer,
  unique ("Unit Price", "Status"),
  foreign key ("Part Of") references "order items" ("Item No"),
  foreign key ("product") references "Products" ("Product No")
);
create table "Products" (
  "Product No" integer not null,
  primary key ("Product No")
);
-- data
create index "ix_order_items_0" on "order items" ("Part Of");
