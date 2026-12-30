create table "t" (
  "a" hugeint check ("a" >= 1 and "a" <= 5),
  "b" decimal(20,4) check ("b" >= 0.5),
  "c" text check ("c" in ('x', 'yy') and length("c") <= 3),
  "d" date check ("d" >= '2020-01-01'),
  "e" timestamp check ("e" <= '2030-01-01 00:00:00'),
  "f" double check ("f" <= 9)
);
-- data
