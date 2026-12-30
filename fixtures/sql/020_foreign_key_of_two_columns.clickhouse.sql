create table `p` (
  `id` Int32,
  `x` Nullable(Int32),
  `y` Nullable(Int32)
) engine=MergeTree order by (`id`);
create table `t` (
  `a` Nullable(Int32),
  `b` Nullable(Int32)
) engine=MergeTree order by tuple();
-- data
