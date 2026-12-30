create table "a" (
  "id" number(19) not null,
  "up" number(19),
  primary key ("id")
);
create table "b" (
  "x" number(19),
  "y" number(19),
  "z" number(19)
);
-- data
alter table "a" add foreign key ("up") references "a" ("id");
alter table "b" add foreign key ("x") references "a" ("id") on delete cascade;
alter table "b" add foreign key ("y") references "a" ("id");
alter table "b" add foreign key ("z") references "a" ("id");
