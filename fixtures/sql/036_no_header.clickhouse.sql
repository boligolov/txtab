create table `t` (
  `column_0` Nullable(Date32),
  `column_1` Nullable(String),
  `c` Nullable(Int32)
) engine=MergeTree order by tuple();
-- data
