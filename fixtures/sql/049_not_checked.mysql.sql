create table `t` (
  `a` varchar(20),
  `b` longtext,
  `c` varchar(20),
  `d` int constraint `ck_t_d` check (`d` >= 1),
  `e` json,
  `f` double,
  `g` varchar(200),
  `h` time(6) constraint `ck_t_h` check (`h` >= '08:00'),
  `i` int
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
