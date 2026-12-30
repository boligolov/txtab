create table `a` (
  `id` Int32,
  `b` Nullable(Int32)
) engine=MergeTree order by (`id`);
create table `b` (
  `id` Int32,
  `a` Nullable(Int32)
) engine=MergeTree order by (`id`);
-- data
