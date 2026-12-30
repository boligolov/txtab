create table "t" (
  "a" clob,
  "b" number(10) check ("b" >= 1),
  "c" binary_float check ("c" >= cast(to_binary_double('0.1') as binary_float))
);
-- data
