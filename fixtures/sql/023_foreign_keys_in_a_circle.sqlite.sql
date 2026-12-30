create table "a" (
  "id" integer not null,
  "b" integer,
  primary key ("id"),
  foreign key ("b") references "b" ("id")
);
create table "b" (
  "id" integer not null,
  "a" integer,
  primary key ("id"),
  foreign key ("a") references "a" ("id")
);
-- data
