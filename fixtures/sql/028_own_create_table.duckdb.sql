create table "orders" (
  "id" bigint not null,
  primary key ("id")
);
create table "lines" (
  "order_id" bigint,
  foreign key ("order_id") references "orders" ("id")
);
-- data
