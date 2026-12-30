create table `p` (
  `id` Nullable(Int32),
  `n` Nullable(Int32)
) engine=MergeTree order by tuple();
create table `t` (
  `a` Nullable(Int32)
) engine=MergeTree order by tuple();
-- data
