create table "t" (
  "id" integer not null,
  "parent" integer,
  primary key ("id")
);
-- data
alter table "t" add foreign key ("parent") references "t" ("id");
