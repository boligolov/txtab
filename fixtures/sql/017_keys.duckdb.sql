create table "t" (
  "a" integer not null,
  "b" integer not null,
  "c" integer,
  "d" integer not null,
  primary key ("a", "b"),
  unique ("c", "d"),
  unique ("d"),
  unique ("c")
);
-- data
create index "ix_t_0" on "t" ("d", "a");
create index "ix_t_1" on "t" ("c");
