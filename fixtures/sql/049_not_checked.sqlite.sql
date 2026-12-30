create table "t" (
  "a" varchar(20),
  "b" text,
  "c" varchar(20),
  "d" thing,
  "e" text,
  "f" real,
  "g" numeric(2000,2) check ("g" >= 0),
  "h" text,
  "i" integer
);
-- data
