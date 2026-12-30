create table "t" (
  "a" varchar(20),
  "b" text,
  "c" varchar(20),
  "d" bigint,
  "e" text[],
  "f" double precision check ("f" <= 'Infinity'),
  "g" text,
  "h" time check ("h" >= '08:00'),
  "i" integer
);
-- data
