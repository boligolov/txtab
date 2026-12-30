create table "t" (
  "i" integer check ("i" >= -3 and "i" <= 7),
  "l" bigint not null check ("l" >= 1),
  "d" decimal(12,2) check ("d" <= 9.50),
  "f" float check ("f" >= cast(0.1 as float) and "f" <= cast(0.7 as float)),
  "g" double check ("g" >= 0.1),
  "day" date check ("day" >= '2026-01-01' and "day" <= '2026-12-31'),
  "at" timestamp check ("at" >= '2026-01-01 00:00:00'),
  "moment" timestamptz check ("moment" <= '2026-12-31 21:59:59.5+00:00'),
  "n" integer check ("n" in (1, 2, 3) and "n" >= 2)
);
-- data
