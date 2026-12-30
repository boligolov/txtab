create table `t` (
  `a` json not null,
  `b` varbinary(255),
  `c` json,
  `d` varchar(2000),
  `e` int,
  unique (`b`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
