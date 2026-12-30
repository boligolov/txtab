create table `t` (
  `a` String,
  `b` Nullable(String),
  `c` Nullable(DateTime64(6,'UTC')),
  `d` Nullable(String)
) engine=MergeTree order by (`a`);
-- data
