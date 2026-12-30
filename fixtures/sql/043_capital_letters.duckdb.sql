create sequence "seq_Order_Line_Id" start with 6;
create table "Order_Line" (
  "Id" bigint default nextval('"seq_Order_Line_Id"') not null,
  "Parent" bigint,
  primary key ("Id"),
  foreign key ("Parent") references "Order_Line" ("Id")
);
-- data
comment on column "Order_Line"."Parent" is 'The line it belongs to';
create index "ix_Order_Line_0" on "Order_Line" ("Parent");
