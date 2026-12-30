create table `t` (
  `i` Nullable(Int32),
  `l` Int64,
  `d` Nullable(Decimal(12,2)),
  `f` Nullable(Float32),
  `g` Nullable(Float64),
  `day` Nullable(Date32),
  `at` Nullable(DateTime64(3,'UTC')),
  `moment` Nullable(DateTime64(3,'UTC')),
  `n` Nullable(Int32)
) engine=MergeTree order by tuple();
-- data
alter table `t` add constraint `ck_t_i` check (`i` is null or (`i` >= -3 and `i` <= 7));
alter table `t` add constraint `ck_t_l` check (`l` >= 1);
alter table `t` add constraint `ck_t_d` check (`d` is null or (`d` <= 9.50));
alter table `t` add constraint `ck_t_f` check (`f` is null or (`f` >= cast(0.1 as Float32) and `f` <= cast(0.7 as Float32)));
alter table `t` add constraint `ck_t_g` check (`g` is null or (`g` >= 0.1));
alter table `t` add constraint `ck_t_day` check (`day` is null or (`day` >= '2026-01-01' and `day` <= '2026-12-31'));
alter table `t` add constraint `ck_t_at` check (`at` is null or (`at` >= '2026-01-01 00:00:00'));
alter table `t` add constraint `ck_t_moment` check (`moment` is null or (`moment` <= '2026-12-31 21:59:59.5'));
alter table `t` add constraint `ck_t_n` check (`n` is null or (`n` in (1, 2, 3) and `n` >= 2));
