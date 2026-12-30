create table "t" (
  "a" number(9) check ("a" >= 1 and "a" <= 5),
  "b" number(20,4) check ("b" >= 0.5),
  "c" varchar2(3) check ("c" in ('x', 'yy') and length("c") <= 3),
  "d" date check ("d" >= date '2020-01-01'),
  "e" timestamp(3) check ("e" <= timestamp '2030-01-01 00:00:00'),
  "f" binary_double check ("f" <= to_binary_double('9'))
);
-- data
