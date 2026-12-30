create table "t" (
  "a" varchar(20),
  "b" varchar,
  "c" varchar(20),
  "d" integer check ("d" >= 1),
  "e" varchar[],
  "f" double check ("f" <= 'Infinity'),
  "g" varchar(200),
  "h" time check ("h" >= '08:00'),
  "i" integer
);
-- data
