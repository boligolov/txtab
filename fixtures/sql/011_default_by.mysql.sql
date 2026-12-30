create table `t` (
  `a` datetime(6) default current_timestamp(6),
  `b` date default (current_date),
  `c` char(36) default (uuid()),
  `d` datetime(3) default current_timestamp(3)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
