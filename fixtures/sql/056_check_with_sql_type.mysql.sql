create table `t` (
  `a` INT unsigned constraint `ck_t_a` check (`a` >= 1 and `a` <= 5),
  `b` decimal(20,4) constraint `ck_t_b` check (`b` >= 0.5),
  `c` char(3) constraint `ck_t_c` check (`c` in ('x', 'yy') and char_length(`c`) <= 3),
  `d` date constraint `ck_t_d` check (`d` >= '2020-01-01'),
  `e` datetime constraint `ck_t_e` check (`e` <= '2030-01-01 00:00:00'),
  `f` double constraint `ck_t_f` check (`f` <= 9)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
