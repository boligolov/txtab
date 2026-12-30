create table "t" (
  "a" inet default '10.0.0.1',
  "b" varchar(8) check ("b" in ('x', 'y')),
  "c" smallint
);
-- data
