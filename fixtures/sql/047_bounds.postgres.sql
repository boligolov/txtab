create table "t" (
  "i" integer check ("i" >= -3 and "i" <= 7),
  "l" bigint not null check ("l" >= 1),
  "d" numeric(12,2) check ("d" <= 9.50),
  "f" real check ("f" >= cast(0.1 as real) and "f" <= cast(0.7 as real)),
  "g" double precision check ("g" >= 0.1),
  "day" date check ("day" >= '2026-01-01' and "day" <= '2026-12-31'),
  "at" timestamp(3) check ("at" >= '2026-01-01 00:00:00'),
  "moment" timestamptz(3) check ("moment" <= '2026-12-31 21:59:59.5+00:00'),
  "n" integer check ("n" in (1, 2, 3) and "n" >= 2)
);
-- data
