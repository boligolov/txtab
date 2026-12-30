create table `t` (
  `a` varchar(20) constraint `ck_t_a` check (char_length(`a`) >= 2 and char_length(`a`) <= 3),
  `b` longtext constraint `ck_t_b` check (char_length(`b`) <= 5000),
  `c` varchar(10) constraint `ck_t_c` check (`c` in ('new', 'done') and char_length(`c`) >= 1)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
