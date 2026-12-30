create table `t` (
  `a` Array(Nullable(Int32)) default [1,2],
  `b` Array(Nullable(String)) default ['a','it''s'],
  `c` Array(Nullable(Decimal(12,2))) default [1.50,NULL]
) engine=MergeTree order by tuple();
-- data
