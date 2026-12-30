create table "t" (
  "a" integer
);
create table "p" (
  "id" integer not null,
  "x" integer,
  "y" integer,
  primary key ("id"),
  unique ("x", "y")
);
-- data
alter table "t" add foreign key ("a") references "p" ("id");
