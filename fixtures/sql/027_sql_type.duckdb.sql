create table "t" (
  "a" varchar(10) default '10.0.0.1',
  "b" varchar(9) check ("b" in ('x', 'y')),
  "c" integer
);
-- data
