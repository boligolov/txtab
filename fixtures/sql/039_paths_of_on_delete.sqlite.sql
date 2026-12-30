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
  primary key ("id"),
  foreign key ("p") references "p" ("id") on delete cascade,
  foreign key ("up") references "a" ("id") on delete set null
);
create table "b" (
  "id" integer not null,
  "a" integer,
  "p" integer,
  primary key ("id"),
  foreign key ("a") references "a" ("id") on delete cascade,
  foreign key ("p") references "p" ("id") on delete cascade
);
-- data
