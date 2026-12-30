create table "t" (
  "a" varchar check (length("a") <= 20),
  "b" integer check ("b" >= 1),
  "c" float check ("c" >= cast(0.1 as float))
);
-- data
