create table `t` (
  `a` Nullable(String),
  `b` Nullable(String)
) engine=MergeTree order by tuple();
-- data
