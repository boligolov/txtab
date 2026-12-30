create table "a" (
  "id" bigint not null,
  "up" bigint,
  primary key ("id")
);
create table "b" (
  "x" bigint,
  "y" bigint,
  "z" bigint
);
-- data
alter table "a" add foreign key ("up") references "a" ("id") on update cascade;
alter table "b" add foreign key ("x") references "a" ("id") on delete cascade;
alter table "b" add foreign key ("y") references "a" ("id") on update cascade;
alter table "b" add foreign key ("z") references "a" ("id") on update cascade;
