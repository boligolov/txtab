create table `t` (
  `a` Nullable(String),
  `b` Nullable(Int32),
  `c` Nullable(Float32)
) engine=MergeTree order by tuple();
-- data
alter table `t` add constraint `ck_t_a` check (`a` is null or (lengthUTF8(`a`) <= 20));
alter table `t` add constraint `ck_t_b` check (`b` is null or (`b` >= 1));
alter table `t` add constraint `ck_t_c` check (`c` is null or (`c` >= cast(0.1 as Float32)));
