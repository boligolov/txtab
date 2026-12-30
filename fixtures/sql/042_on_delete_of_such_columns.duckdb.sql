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
  foreign key ("a") references "p" ("id")
);
create table "t01" (
  "k" integer not null,
  "a" integer default 1 not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id")
);
create table "t10" (
  "k" integer not null,
  "a" integer not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id")
);
create table "t11" (
  "k" integer not null,
  "a" integer default 1 not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id")
);
create table "t20" (
  "k" integer not null,
  "a" integer not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id")
);
create table "t21" (
  "k" integer not null,
  "a" integer default 1 not null,
  primary key ("k"),
  foreign key ("a") references "p" ("id")
);
create sequence "seq_u_id" start with 1;
create table "u" (
  "id" integer default nextval('"seq_u_id"') not null,
  primary key ("id"),
  foreign key ("id") references "p" ("id")
);
-- data
