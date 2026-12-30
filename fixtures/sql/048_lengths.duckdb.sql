create table "t" (
  "a" varchar(20) check (length("a") >= 2 and length("a") <= 3),
  "b" varchar check (length("b") <= 5000),
  "c" varchar(10) check ("c" in ('new', 'done') and length("c") >= 1)
);
-- data
