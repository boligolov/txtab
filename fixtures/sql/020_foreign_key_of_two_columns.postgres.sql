create table "p" (
  "id" integer not null,
  "x" integer,
  "y" integer,
  primary key ("id"),
  unique ("x", "y")
);
create table "t" (
  "a" integer,
  "b" integer
);
-- data
alter table "t" add foreign key ("a", "b") references "p" ("x", "y");
