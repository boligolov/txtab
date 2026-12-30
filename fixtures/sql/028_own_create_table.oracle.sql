create table "orders" (
  "id" number(19) not null,
  primary key ("id")
);
create table "lines" (
  "order_id" number(19)
);
-- data
alter table "lines" add foreign key ("order_id") references "orders" ("id");
