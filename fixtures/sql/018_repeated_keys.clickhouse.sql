create table `t` (
  `a` Int32,
  `b` Nullable(Int32)
) engine=MergeTree order by (`a`);
-- data
