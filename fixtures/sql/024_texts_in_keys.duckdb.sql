create table "t" (
  "a" varchar not null,
  "b" varchar(50),
  "c" timestamptz,
  "d" varchar,
  primary key ("a"),
  unique ("b", "c")
);
-- data
create index "ix_t_0" on "t" ("d");
