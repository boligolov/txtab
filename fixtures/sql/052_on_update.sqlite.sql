create table "a" (
  "id" integer not null,
  primary key ("id")
);
create table "b" (
  "x" integer,
  foreign key ("x") references "a" ("id") on update restrict
);
create table "c" (
  "x" integer,
  foreign key ("x") references "a" ("id") on delete cascade on update cascade
);
create table "d" (
  "x" integer,
  foreign key ("x") references "a" ("id") on update set null
);
create table "e" (
  "x" integer not null,
  foreign key ("x") references "a" ("id") on update set null
);
create table "f" (
  "x" integer default 1,
  foreign key ("x") references "a" ("id") on update set default
);
create table "g" (
  "x" integer,
  foreign key ("x") references "a" ("id")
);
-- data
