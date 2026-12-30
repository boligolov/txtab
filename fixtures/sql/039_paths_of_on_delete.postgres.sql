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
  primary key ("id")
);
create table "b" (
  "id" integer not null,
  "a" integer,
  "p" integer,
  primary key ("id")
);
-- data
alter table "a" add foreign key ("p") references "p" ("id") on delete cascade;
alter table "a" add foreign key ("up") references "a" ("id") on delete set null;
alter table "b" add foreign key ("a") references "a" ("id") on delete cascade;
alter table "b" add foreign key ("p") references "p" ("id") on delete cascade;
