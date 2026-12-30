CREATE TABLE orders (id integer PRIMARY KEY, extra int);
create table "lines" (
  "order_id" integer,
  foreign key ("order_id") references "orders" ("id")
);
-- data
