create table "p" (
  "id" number(10) not null,
  "x" number(10),
  "y" number(10),
  primary key ("id"),
  unique ("x", "y")
);
create table "a" (
  "id" number(10) not null,
  "p" number(10),
  "up" number(10),
  primary key ("id")
);
create table "b" (
  "id" number(10) not null,
  "a" number(10),
  "p" number(10),
  primary key ("id")
);
-- data
alter table "a" add foreign key ("p") references "p" ("id") on delete cascade;
alter table "a" add foreign key ("up") references "a" ("id") on delete set null;
alter table "b" add foreign key ("a") references "a" ("id") on delete cascade;
alter table "b" add foreign key ("p") references "p" ("id") on delete cascade;
