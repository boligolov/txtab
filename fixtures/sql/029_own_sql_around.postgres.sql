CREATE SEQUENCE first;
CREATE SEQUENCE second_first;
create table "t" (
  "a" integer
);
-- data
create index "ix_t_0" on "t" ("a");
CREATE INDEX second ON t (a);
CREATE INDEX third ON t (a);
