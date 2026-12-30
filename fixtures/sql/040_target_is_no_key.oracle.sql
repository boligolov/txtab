create table "p" (
  "id" number(10) not null,
  "x" number(10),
  "y" number(10),
  primary key ("id"),
  unique ("x", "y")
);
create table "t" (
  "a" number(10)
);
-- data
