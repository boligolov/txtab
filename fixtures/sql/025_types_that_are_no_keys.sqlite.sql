create table "t" (
  "a" text not null,
  "b" blob,
  "c" text,
  "d" varchar(2000),
  "e" integer,
  primary key ("a"),
  unique ("b")
);
-- data
create index "ix_t_0" on "t" ("c");
create index "ix_t_1" on "t" ("d", "e");
