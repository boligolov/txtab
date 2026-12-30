create table "t" (
  "a" integer not null,
  "b" integer,
  "c" varchar(20) not null,
  "d" varchar(20) check ("d" in ('new', 'it''s')),
  "e" smallint check ("e" in (1, 2, 9)),
  "f" text check ("f" in ('a', 'b')),
  "g" text[],
  unique ("b"),
  unique ("c")
);
-- data
