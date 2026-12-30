create table "t" (
  "a" number(10),
  "b" number(10)
);
-- data
comment on column "t"."a" is 'Сумма, it''s';
comment on table "t" is 'It''s a "test" \ #1';
