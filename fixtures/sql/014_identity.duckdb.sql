create sequence "seq_t_id" start with 10;
create table "t" (
  "id" bigint default nextval('"seq_t_id"') not null,
  "x" integer,
  primary key ("id")
);
-- data
