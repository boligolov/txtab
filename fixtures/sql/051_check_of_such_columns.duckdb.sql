create sequence "seq_a_id" start with 1;
create table "a" (
  "id" bigint default nextval('"seq_a_id"') not null check ("id" >= 1),
  primary key ("id")
);
create table "b" (
  "x" bigint check ("x" in (1, 2)),
  "y" bigint check ("y" >= 1),
  "z" bigint check ("z" >= 1),
  foreign key ("x") references "a" ("id"),
  foreign key ("y") references "a" ("id"),
  foreign key ("z") references "a" ("id")
);
-- data
