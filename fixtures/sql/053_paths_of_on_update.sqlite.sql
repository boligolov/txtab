create table "a" (
  "id" integer not null,
  "up" integer,
  primary key ("id"),
  foreign key ("up") references "a" ("id") on update cascade
);
create table "b" (
  "x" integer,
  "y" integer,
  "z" integer,
  foreign key ("x") references "a" ("id") on delete cascade,
  foreign key ("y") references "a" ("id") on update cascade,
  foreign key ("z") references "a" ("id") on update cascade
);
-- data
