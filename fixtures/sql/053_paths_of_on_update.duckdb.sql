create table "a" (
  "id" bigint not null,
  "up" bigint,
  primary key ("id"),
  foreign key ("up") references "a" ("id")
);
create table "b" (
  "x" bigint,
  "y" bigint,
  "z" bigint,
  foreign key ("x") references "a" ("id"),
  foreign key ("y") references "a" ("id"),
  foreign key ("z") references "a" ("id")
);
-- data
