create table `t` (
  `a` Nullable(String) default 'new',
  `b` Nullable(String) default '{}'
) engine=MergeTree order by tuple();
-- data
