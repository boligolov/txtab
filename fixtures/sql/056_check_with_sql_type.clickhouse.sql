create table `t` (
  `a` Nullable(UInt8),
  `b` Nullable(Decimal(20, 4)),
  `c` Nullable(String),
  `d` Nullable(Date),
  `e` Nullable(DateTime64(3)),
  `f` Nullable(Float64)
) engine=MergeTree order by tuple();
-- data
alter table `t` add constraint `ck_t_a` check (`a` is null or (`a` >= 1 and `a` <= 5));
alter table `t` add constraint `ck_t_b` check (`b` is null or (`b` >= 0.5));
alter table `t` add constraint `ck_t_c` check (`c` is null or (`c` in ('x', 'yy') and lengthUTF8(`c`) <= 3));
alter table `t` add constraint `ck_t_d` check (`d` is null or (`d` >= '2020-01-01'));
alter table `t` add constraint `ck_t_e` check (`e` is null or (`e` <= '2030-01-01 00:00:00'));
alter table `t` add constraint `ck_t_f` check (`f` is null or (`f` <= 9));
