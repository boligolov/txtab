create table `t` (
  `a` int not null,
  `b` int,
  `c` varchar(20) not null,
  `d` varchar(20) check (`d` in ('new', 'it''s')),
  `e` tinyint check (`e` in (1, 2, 9)),
  `f` varchar(255) check (`f` in ('a', 'b')),
  `g` json,
  unique (`b`),
  unique (`c`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
