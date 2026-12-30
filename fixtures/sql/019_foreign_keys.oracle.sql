create table "p" (
  "id" number(10) not null,
  "x" number(10),
  "y" number(10),
  primary key ("id"),
  unique ("x", "y")
);
create table "t" (
  "a" number(10),
  "c0" number(10),
  "c1" number(10),
  "c2" number(10),
  "c3" number(10),
  "c4" number(10)
);
-- data
alter table "t" add foreign key ("a") references "p" ("id");
alter table "t" add foreign key ("c0") references "p" ("id");
alter table "t" add foreign key ("c1") references "p" ("id");
alter table "t" add foreign key ("c2") references "p" ("id") on delete cascade;
alter table "t" add foreign key ("c3") references "p" ("id") on delete set null;
alter table "t" add foreign key ("c4") references "p" ("id");
