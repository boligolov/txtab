create table "t" (
  "id" number(10) not null,
  "parent" number(10),
  primary key ("id")
);
-- data
alter table "t" add foreign key ("parent") references "t" ("id");
