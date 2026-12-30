create table `t` (
  `code` String,
  `n` Nullable(Int32)
) engine=MergeTree order by (`code`);
-- data
