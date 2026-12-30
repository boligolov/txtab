create table `t` (
  `a` Nullable(Int32),
  `b` Nullable(String)
) engine=MergeTree order by tuple();
-- data
alter table `t` add constraint `ck_t_a` check (`a` is null or (`a` >= 9));
