create table "Order_Line" (
  "Id" integer primary key autoincrement,
  "Parent" integer,
  foreign key ("Parent") references "Order_Line" ("Id")
);
-- data
create index "ix_Order_Line_0" on "Order_Line" ("Parent");
