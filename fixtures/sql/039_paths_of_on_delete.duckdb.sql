create table "p" (
  "id" integer not null,
  "x" integer,
  "y" integer,
  primary key ("id"),
  unique ("x", "y")
);
create table "a" (
  "id" integer not null,
  "p" integer,
  "up" integer,
  primary key ("id"),
  foreign key ("p") references "p" ("id"),
  foreign key ("up") references "a" ("id")
);
create table "b" (
  "id" integer not null,
  "a" integer,
  "p" integer,
  primary key ("id"),
  foreign key ("a") references "a" ("id"),
  foreign key ("p") references "p" ("id")
);
-- data
