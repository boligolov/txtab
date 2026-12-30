create table "t" (
  "a" varchar2(255 char) not null,
  "b" varchar2(50 char),
  "c" timestamp(6) with local time zone,
  "d" varchar2(255 char),
  primary key ("a"),
  unique ("b", "c")
);
-- data
create index "ix_t_0" on "t" ("d");
