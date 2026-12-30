create schema if not exists "shop";
create sequence "shop"."seq_orders_id" start with 1;
create table "shop"."orders" (
  "id" bigint default nextval('"shop"."seq_orders_id"') not null,
  "client" bigint,
  primary key ("id")
);
create schema if not exists "archive";
create table "archive"."orders" (
  "id" bigint not null,
  primary key ("id")
);
create table "notes" (
  "x" integer,
  "order" bigint
);
-- data
comment on column "shop"."orders"."id" is 'Number';
create index "ix_orders_0" on "shop"."orders" ("client");
comment on table "shop"."orders" is 'Orders';
comment on table "notes" is 'Notes';
