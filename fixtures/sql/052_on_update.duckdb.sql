create table "a" (
  "id" bigint not null,
  primary key ("id")
);
create table "b" (
  "x" bigint,
  foreign key ("x") references "a" ("id")
);
create table "c" (
  "x" bigint,
  foreign key ("x") references "a" ("id")
);
create table "d" (
  "x" bigint,
  foreign key ("x") references "a" ("id")
);
create table "e" (
  "x" bigint not null,
  foreign key ("x") references "a" ("id")
);
create table "f" (
  "x" bigint default 1,
  foreign key ("x") references "a" ("id")
);
create table "g" (
  "x" bigint,
  foreign key ("x") references "a" ("id")
);
-- data
