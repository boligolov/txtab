create sequence "seq_orders_id" start with 1;
create table "orders" (
  "id" bigint default nextval('"seq_orders_id"') not null,
  "status" varchar(20) default 'new' not null,
  "amount" decimal(12,2),
  "placed" timestamptz default current_timestamp,
  primary key ("id")
);
-- data
comment on table "orders" is 'Orders of the shop';
