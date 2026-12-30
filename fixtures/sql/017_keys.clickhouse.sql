create table `t` (
  `a` Int32,
  `b` Int32,
  `c` Nullable(Int32),
  `d` Int32
) engine=MergeTree order by (`a`, `b`);
-- data
