create table "t" (
  "a" char(10) default '10.0.0.1',
  "b" varchar2(9 char) check ("b" in ('x', 'y')),
  "c" number(10)
);
-- data
