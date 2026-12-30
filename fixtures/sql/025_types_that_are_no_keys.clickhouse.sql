create table `t` (
  `a` String,
  `b` Nullable(String),
  `c` Array(Nullable(Int32)),
  `d` Nullable(String),
  `e` Nullable(Int32)
) engine=MergeTree order by (`a`);
-- data
