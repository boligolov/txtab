create table `t` (
  `a` mediumint(9) check (`a` >= 1 and `a` <= 5),
  `b` double check (`b` >= 0.5),
  `c` tinytext check (`c` in ('x', 'yy') and char_length(`c`) <= 3),
  `d` date check (`d` >= '2020-01-01'),
  `e` datetime(3) check (`e` <= '2030-01-01 00:00:00'),
  `f` double check (`f` <= 9)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
