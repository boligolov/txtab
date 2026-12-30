create table "t" (
  "a" clob not null,
  "b" raw(255),
  "c" clob,
  "d" varchar2(2000 char),
  "e" number(10),
  unique ("b")
);
-- data
create index "ix_t_0" on "t" ("d", "e");
