create table "a" (
  "id" number(10) not null,
  "b" number(10),
  primary key ("id")
);
create table "b" (
  "id" number(10) not null,
  "a" number(10),
  primary key ("id")
);
-- data
alter table "a" add foreign key ("b") references "b" ("id");
alter table "b" add foreign key ("a") references "a" ("id");
