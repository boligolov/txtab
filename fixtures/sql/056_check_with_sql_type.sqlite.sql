create table "t" (
  "a" INT check ("a" >= 1 and "a" <= 5),
  "b" decimal(20, 4) check ("b" >= 0.5),
  "c" nchar(3) check ("c" in ('x', 'yy') and length("c") <= 3),
  "d" date check ("d" >= '2020-01-01'),
  "e" text,
  "f" float check ("f" <= 9)
);
-- data
