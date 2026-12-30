create table "p" (
  "id" integer not null,
  "x" integer,
  "y" integer,
  primary key ("id"),
  unique ("x", "y")
);
create table "t" (
  "a" integer,
  "c0" integer,
  "c1" integer,
  "c2" integer,
  "c3" integer,
  "c4" integer
);
-- data
alter table "t" add foreign key ("a") references "p" ("id");
alter table "t" add foreign key ("c0") references "p" ("id");
alter table "t" add foreign key ("c1") references "p" ("id") on delete restrict;
alter table "t" add foreign key ("c2") references "p" ("id") on delete cascade;
alter table "t" add foreign key ("c3") references "p" ("id") on delete set null;
alter table "t" add foreign key ("c4") references "p" ("id") on delete set default;
