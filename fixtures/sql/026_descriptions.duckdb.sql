create table "t" (
  "a" integer,
  "b" integer
);
-- data
comment on column "t"."a" is 'Сумма, it''s';
comment on table "t" is 'It''s a "test" \ #1';
