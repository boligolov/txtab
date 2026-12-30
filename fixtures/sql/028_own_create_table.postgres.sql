CREATE TABLE orders (id bigint PRIMARY KEY, extra int);
create table "lines" (
  "order_id" bigint
);
-- data
alter table "lines" add foreign key ("order_id") references "orders" ("id");
