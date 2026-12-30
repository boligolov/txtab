create table "p" (
  "id" integer not null,
  "x" integer,
  "y" integer,
  primary key ("id"),
  unique ("x", "y")
);
create table "t00" (
  "k" integer not null,
  "a" integer not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id") on delete cascade
);
create table "t01" (
  "k" integer not null,
  "a" integer default 1 not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id") on delete cascade
);
create table "t10" (
  "k" integer not null,
  "a" integer not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id") on delete set null
);
create table "t11" (
  "k" integer not null,
  "a" integer default 1 not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id") on delete set null
);
create table "t20" (
  "k" integer not null,
  "a" integer not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id") on delete set default
);
create table "t21" (
  "k" integer not null,
  "a" integer default 1 not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id") on delete set default
);
create table "u" (
  "id" integer primary key autoincrement,
  foreign key ("id") references "p" ("id") on delete cascade
);
-- data
