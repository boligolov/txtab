create table "a" (
  "id" integer not null,
  "b" integer,
  primary key ("id")
);
create table "b" (
  "id" integer not null,
  "a" integer,
  primary key ("id")
);
-- data
alter table "a" add foreign key ("b") references "b" ("id");
alter table "b" add foreign key ("a") references "a" ("id");
