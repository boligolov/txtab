create table "t" (
  "a" int check ("a" >= 1 and "a" <= 5),
  "b" numeric(20, 4) check ("b" >= 0.5),
  "c" char(3) check ("c" in ('x', 'yy') and char_length("c") <= 3),
  "d" date check ("d" >= '2020-01-01'),
  "e" timestamp(0) without time zone check ("e" <= '2030-01-01 00:00:00'),
  "f" float8 check ("f" <= 9)
);
-- data
