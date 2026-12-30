create table `t` (
  `a` longtext constraint `ck_t_a` check (char_length(`a`) <= 20),
  `b` int constraint `ck_t_b` check (`b` >= 1),
  `c` float constraint `ck_t_c` check (`c` >= cast(0.1 as float))
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
