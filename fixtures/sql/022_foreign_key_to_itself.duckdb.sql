create table "t" (
  "id" integer not null,
  "parent" integer,
  primary key ("id"),
  foreign key ("parent") references "t" ("id")
);
-- data
