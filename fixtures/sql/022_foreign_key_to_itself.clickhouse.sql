create table `t` (
  `id` Int32,
  `parent` Nullable(Int32)
) engine=MergeTree order by (`id`);
-- data
