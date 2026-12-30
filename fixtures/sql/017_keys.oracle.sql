create table "t" (
  "a" number(10) not null,
  "b" number(10) not null,
  "c" number(10),
  "d" number(10) not null,
  primary key ("a", "b"),
  unique ("c", "d"),
  unique ("d"),
  unique ("c")
);
-- data
create index "ix_t_0" on "t" ("d", "a");
