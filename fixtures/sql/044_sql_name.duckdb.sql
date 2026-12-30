create table "Products" (
  "Product No" bigint not null,
  primary key ("Product No")
);
create sequence "seq_order_items_id" start with 1;
create table "order items" (
  "Item No" bigint default nextval('"seq_order_items_id"') not null,
  "Unit Price" decimal(12,2) check ("Unit Price" >= 0),
  "Status" varchar(10) check ("Status" in ('new', 'done')),
  "Part Of" bigint,
  "product" bigint,
  primary key ("Item No"),
  unique ("Unit Price", "Status"),
  foreign key ("Part Of") references "order items" ("Item No"),
  foreign key ("product") references "Products" ("Product No")
);
-- data
comment on column "order items"."Unit Price" is 'Without VAT';
create index "ix_order_items_0" on "order items" ("Part Of");
comment on table "order items" is 'Lines of orders';
