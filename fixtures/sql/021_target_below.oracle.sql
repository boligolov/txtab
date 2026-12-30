create table "t" (
  "a" number(10)
);
create table "p" (
  "id" number(10) not null,
  "x" number(10),
  "y" number(10),
  primary key ("id"),
  unique ("x", "y")
);
-- data
alter table "t" add foreign key ("a") references "p" ("id");
