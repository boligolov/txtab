create table `t` (
  `a` longtext check (char_length(`a`) <= 20),
  `b` int check (`b` >= 1),
  `c` float check (`c` >= cast(0.1 as float))
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
