create table "t" (
  "a" json not null,
  "b" blob,
  "c" integer[],
  "d" varchar(2000),
  "e" integer,
  primary key ("a"),
  unique ("b")
);
-- data
create index "ix_t_0" on "t" ("d", "e");
