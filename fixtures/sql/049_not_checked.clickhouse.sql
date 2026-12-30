create table `t` (
  `a` Nullable(String),
  `b` Nullable(String),
  `c` Nullable(String),
  `d` Nullable(Int32),
  `e` Array(Nullable(String)),
  `f` Nullable(Float64),
  `g` Nullable(String),
  `h` Nullable(String),
  `i` Nullable(Int32)
) engine=MergeTree order by tuple();
-- data
alter table `t` add constraint `ck_t_d` check (`d` is null or (`d` >= 1));
