create table "t" (
  "a" integer not null,
  "b" integer,
  primary key ("a"),
  unique ("b")
);
-- data
create index "ix_t_0" on "t" ("a");
create index "ix_t_1" on "t" ("b");
create index "ix_t_2" on "t" ("b");
