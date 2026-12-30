create table "orders" (
  "id" integer primary key autoincrement,
  "status" varchar(20) default 'new' not null,
  "amount" numeric(12,2),
  "placed" text default current_timestamp
);
-- data
