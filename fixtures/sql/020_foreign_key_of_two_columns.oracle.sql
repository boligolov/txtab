create table "p" (
  "id" number(10) not null,
  "x" number(10),
  "y" number(10),
  primary key ("id"),
  unique ("x", "y")
);
create table "t" (
  "a" number(10),
  "b" number(10)
);
-- data
alter table "t" add foreign key ("a", "b") references "p" ("x", "y");
