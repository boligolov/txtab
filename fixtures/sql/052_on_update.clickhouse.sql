create table `a` (
  `id` Int64
) engine=MergeTree order by (`id`);
create table `b` (
  `x` Nullable(Int64)
) engine=MergeTree order by tuple();
create table `c` (
  `x` Nullable(Int64)
) engine=MergeTree order by tuple();
create table `d` (
  `x` Nullable(Int64)
) engine=MergeTree order by tuple();
create table `e` (
  `x` Int64
) engine=MergeTree order by tuple();
create table `f` (
  `x` Nullable(Int64) default 1
) engine=MergeTree order by tuple();
create table `g` (
  `x` Nullable(Int64)
) engine=MergeTree order by tuple();
-- data
