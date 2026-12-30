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
  foreign key ("c1") references "p" ("id") on delete restrict,
  foreign key ("c2") references "p" ("id") on delete cascade,
  foreign key ("c3") references "p" ("id") on delete set null,
  foreign key ("c4") references "p" ("id") on delete set default
);
-- data
