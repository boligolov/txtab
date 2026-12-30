create table "p" (
  "id" integer not null,
  "x" integer,
  "y" integer,
  primary key ("id"),
  unique ("x", "y")
);
create table "t" (
  "a" integer,
  "c0" integer,
  "c1" integer,
  "c2" integer,
  "c3" integer,
  "c4" integer,
  foreign key ("a") references "p" ("id"),
  foreign key ("c0") references "p" ("id"),
  foreign key ("c1") references "p" ("id"),
  foreign key ("c2") references "p" ("id"),
  foreign key ("c3") references "p" ("id"),
  foreign key ("c4") references "p" ("id")
);
-- data
