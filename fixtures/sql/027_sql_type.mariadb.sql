create table `t` (
  `a` varchar(10) default '10.0.0.1',
  `b` varchar(9) check (`b` in ('x', 'y')),
  `c` int
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
