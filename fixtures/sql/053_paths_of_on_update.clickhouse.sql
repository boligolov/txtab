create table `a` (
  `id` Int64,
  `up` Nullable(Int64)
) engine=MergeTree order by (`id`);
create table `b` (
  `x` Nullable(Int64),
  `y` Nullable(Int64),
  `z` Nullable(Int64)
) engine=MergeTree order by tuple();
-- data
