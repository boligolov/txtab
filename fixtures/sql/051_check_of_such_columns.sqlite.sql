create table "a" (
  "id" integer primary key autoincrement check ("id" >= 1)
);
create table "b" (
  "x" integer check ("x" in (1, 2)),
  "y" integer check ("y" >= 1),
  "z" integer check ("z" >= 1),
  foreign key ("x") references "a" ("id") on delete set null,
  foreign key ("y") references "a" ("id") on update cascade,
  foreign key ("z") references "a" ("id") on delete cascade
);
-- data
