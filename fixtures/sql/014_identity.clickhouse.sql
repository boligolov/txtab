create table `t` (
  `id` Int64,
  `x` Nullable(Int32)
) engine=MergeTree order by (`id`);
-- data
