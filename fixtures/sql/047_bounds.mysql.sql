create table `t` (
  `i` int constraint `ck_t_i` check (`i` >= -3 and `i` <= 7),
  `l` bigint not null constraint `ck_t_l` check (`l` >= 1),
  `d` decimal(12,2) constraint `ck_t_d` check (`d` <= 9.50),
  `f` float constraint `ck_t_f` check (`f` >= cast(0.1 as float) and `f` <= cast(0.7 as float)),
  `g` double constraint `ck_t_g` check (`g` >= 0.1),
  `day` date constraint `ck_t_day` check (`day` >= '2026-01-01' and `day` <= '2026-12-31'),
  `at` datetime(3) constraint `ck_t_at` check (`at` >= '2026-01-01 00:00:00'),
  `moment` datetime(3) constraint `ck_t_moment` check (`moment` <= '2026-12-31 21:59:59.5'),
  `n` int constraint `ck_t_n` check (`n` in (1, 2, 3) and `n` >= 2)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
