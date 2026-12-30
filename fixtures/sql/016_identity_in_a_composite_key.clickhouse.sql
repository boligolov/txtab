create table `t` (
  `shop` Int32,
  `n` Int32
) engine=MergeTree order by (`shop`, `n`);
-- data
