create table `t` (
  `a` Nullable(Int32)
) engine=MergeTree order by tuple();
-- data
