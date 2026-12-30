create table "t" (
  "a" text check (length("a") <= 20),
  "b" integer check ("b" >= 1),
  "c" real check ("c" >= cast(0.1 as real))
);
-- data
