create table `p` (
  `id` Int32,
  `x` Nullable(Int32),
  `y` Nullable(Int32)
) engine=MergeTree order by (`id`);
create table `t00` (
  `k` Int32,
  `a` Int32
) engine=MergeTree order by (`k`);
create table `t01` (
  `k` Int32,
  `a` Int32 default 1
) engine=MergeTree order by (`k`);
create table `t10` (
  `k` Int32,
  `a` Int32
) engine=MergeTree order by (`k`);
create table `t11` (
  `k` Int32,
  `a` Int32 default 1
) engine=MergeTree order by (`k`);
create table `t20` (
  `k` Int32,
  `a` Int32
) engine=MergeTree order by (`k`);
create table `t21` (
  `k` Int32,
  `a` Int32 default 1
) engine=MergeTree order by (`k`);
create table `u` (
  `id` Int32
) engine=MergeTree order by (`id`);
-- data
