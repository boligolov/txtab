create table "t" (
  "a" number(10) not null,
  "b" number(10),
  "c" varchar2(20 char) not null,
  "d" varchar2(20 char) check ("d" in ('new', 'it''s')),
  "e" number(3) check ("e" in (1, 2, 9)),
  "f" varchar2(255 char) check ("f" in ('a', 'b')),
  "g" clob,
  unique ("b"),
  unique ("c")
);
-- data
