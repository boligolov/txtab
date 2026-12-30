create table `t` (
  `a` Nullable(String) default 'one
two \\n'
) engine=MergeTree order by tuple();
-- data
