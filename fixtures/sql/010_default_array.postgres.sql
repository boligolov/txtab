create table "t" (
  "a" integer[] default '{"1","2"}',
  "b" text[] default '{"a","it''s"}',
  "c" numeric(12,2)[] default '{"1.50",NULL}'
);
-- data
