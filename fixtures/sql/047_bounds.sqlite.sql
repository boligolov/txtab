create table "t" (
  "i" integer check ("i" >= -3 and "i" <= 7),
  "l" integer not null check ("l" >= 1),
  "d" numeric(12,2) check ("d" <= 9.50),
  "f" real check ("f" >= cast(0.1 as real) and "f" <= cast(0.7 as real)),
  "g" real check ("g" >= 0.1),
  "day" text check ("day" >= '2026-01-01' and "day" <= '2026-12-31'),
  "at" text,
  "moment" text,
  "n" integer check ("n" in (1, 2, 3) and "n" >= 2)
);
-- data
