create table `p` (
  `id` Int32,
  `x` Nullable(Int32),
  `y` Nullable(Int32)
) engine=MergeTree order by (`id`);
create table `t` (
  `a` Nullable(Int32),
  `c0` Nullable(Int32),
  `c1` Nullable(Int32),
  `c2` Nullable(Int32),
  `c3` Nullable(Int32),
  `c4` Nullable(Int32)
) engine=MergeTree order by tuple();
-- data
