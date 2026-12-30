create table "t" (
  "i" number(10) check ("i" >= -3 and "i" <= 7),
  "l" number(19) not null check ("l" >= 1),
  "d" number(12,2) check ("d" <= 9.50),
  "f" binary_float check ("f" >= cast(to_binary_double('0.1') as binary_float) and "f" <= cast(to_binary_double('0.7') as binary_float)),
  "g" binary_double check ("g" >= to_binary_double('0.1')),
  "day" date check ("day" >= date '2026-01-01' and "day" <= date '2026-12-31'),
  "at" timestamp(3) check ("at" >= timestamp '2026-01-01 00:00:00'),
  "moment" timestamp(3) with time zone check ("moment" <= timestamp '2026-12-31 21:59:59.5 +00:00'),
  "n" number(10) check ("n" in (1, 2, 3) and "n" >= 2)
);
-- data
