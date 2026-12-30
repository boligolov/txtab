create table `p` (
  `id` Int32,
  `x` Nullable(Int32),
  `y` Nullable(Int32)
) engine=MergeTree order by (`id`);
create table `a` (
  `id` Int32,
  `p` Nullable(Int32),
  `up` Nullable(Int32)
) engine=MergeTree order by (`id`);
create table `b` (
  `id` Int32,
  `a` Nullable(Int32),
  `p` Nullable(Int32)
) engine=MergeTree order by (`id`);
-- data
