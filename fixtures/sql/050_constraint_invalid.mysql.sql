create table `t` (
  `a` int constraint `ck_t_a` check (`a` >= 9),
  `b` varchar(9)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
