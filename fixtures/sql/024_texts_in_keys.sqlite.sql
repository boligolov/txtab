create table "t" (
  "a" text not null,
  "b" varchar(50),
  "c" text,
  "d" text,
  primary key ("a"),
  unique ("b", "c")
);
-- data
create index "ix_t_0" on "t" ("d");
