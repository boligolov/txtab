create table `t` (
  `c0` Array(Nullable(String)),
  `c1` Array(Nullable(Int32)),
  `c2` Array(Nullable(Decimal(12,2))),
  `c3` Array(Nullable(Bool)),
  `c4` Array(Nullable(Date32)),
  `c5` Array(Nullable(DateTime64(6,'UTC'))),
  `c6` Array(Nullable(String))
) engine=MergeTree order by tuple();
-- data
