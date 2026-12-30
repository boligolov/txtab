create table `t` (
  `a` Int32,
  `b` Nullable(Int32),
  `c` String,
  `d` Nullable(String),
  `e` Nullable(Int8),
  `f` Nullable(String),
  `g` Array(Nullable(String))
) engine=MergeTree order by tuple();
-- data
alter table `t` add constraint `ck_t_d` check `d` in ('new', 'it''s');
alter table `t` add constraint `ck_t_e` check `e` in (1, 2, 9);
alter table `t` add constraint `ck_t_f` check `f` in ('a', 'b');
