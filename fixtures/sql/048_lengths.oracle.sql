create table "t" (
  "a" varchar2(20 char) check (length("a") >= 2 and length("a") <= 3),
  "b" clob,
  "c" varchar2(10 char) check ("c" in ('new', 'done') and length("c") >= 1)
);
-- data
