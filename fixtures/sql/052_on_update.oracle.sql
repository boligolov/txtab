create table "a" (
  "id" number(19) not null,
  primary key ("id")
);
create table "b" (
  "x" number(19)
);
create table "c" (
  "x" number(19)
);
create table "d" (
  "x" number(19)
);
create table "e" (
  "x" number(19) not null
);
create table "f" (
  "x" number(19) default 1
);
create table "g" (
  "x" number(19)
);
-- data
alter table "b" add foreign key ("x") references "a" ("id");
alter table "c" add foreign key ("x") references "a" ("id") on delete cascade;
alter table "d" add foreign key ("x") references "a" ("id");
alter table "e" add foreign key ("x") references "a" ("id");
alter table "f" add foreign key ("x") references "a" ("id");
alter table "g" add foreign key ("x") references "a" ("id");
