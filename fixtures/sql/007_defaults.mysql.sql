create table `t` (
  `a` varchar(40) default 'it''s \\\\ " #1',
  `b` int default -5,
  `c` decimal(12,2) default 1.50,
  `d` double default 1e10,
  `e` boolean default true,
  `f` boolean default false,
  `g` date default '2026-01-02',
  `h` time(6) default '03:04:05',
  `i` datetime(6) default '2026-01-02 03:04:05',
  `j` datetime(6) default '2026-01-02 00:04:05',
  `k` char(36) default '0f8fad5b-d9cb-469f-a165-70867728950e',
  `l` varbinary(4) default x'00ff10',
  `m` varchar(9) default ''
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
