create table `t` (
  `a` Nullable(Decimal(31,31)),
  `b` Nullable(Decimal(39,10)),
  `c` Nullable(Decimal(66,2)),
  `d` Nullable(String),
  `e` Nullable(String)
) engine=MergeTree order by tuple();
-- data
