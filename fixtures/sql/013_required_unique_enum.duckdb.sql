create table "t" (
  "a" integer not null,
  "b" integer,
  "c" varchar(20) not null,
  "d" varchar(20) check ("d" in ('new', 'it''s')),
  "e" tinyint check ("e" in (1, 2, 9)),
  "f" varchar check ("f" in ('a', 'b')),
  "g" varchar[],
  unique ("b"),
  unique ("c")
);
-- data
