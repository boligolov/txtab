create table `t` (
  `a` Nullable(String) default '10.0.0.1',
  `b` Nullable(String),
  `c` Nullable(Int32)
) engine=MergeTree order by tuple();
-- data
alter table `t` add constraint `ck_t_b` check (`b` is null or (`b` in ('x', 'y')));
