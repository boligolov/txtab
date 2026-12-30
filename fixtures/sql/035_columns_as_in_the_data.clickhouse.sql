create table `t` (
  `a` Nullable(Int32),
  `b` Nullable(String),
  `c` Nullable(Int32),
  `absent` Nullable(Int32)
) engine=MergeTree order by tuple();
-- data
