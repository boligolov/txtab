create table "a" (
  "id" bigint not null,
  primary key ("id")
);
create table "b" (
  "x" bigint
);
create table "c" (
  "x" bigint
);
create table "d" (
  "x" bigint
);
create table "e" (
  "x" bigint not null
);
create table "f" (
  "x" bigint default 1
);
create table "g" (
  "x" bigint
);
-- data
alter table "b" add foreign key ("x") references "a" ("id") on update restrict;
alter table "c" add foreign key ("x") references "a" ("id") on delete cascade on update cascade;
alter table "d" add foreign key ("x") references "a" ("id") on update set null;
alter table "e" add foreign key ("x") references "a" ("id") on update set null;
alter table "f" add foreign key ("x") references "a" ("id") on update set default;
alter table "g" add foreign key ("x") references "a" ("id");
