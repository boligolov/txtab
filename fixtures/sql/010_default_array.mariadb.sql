create table `t` (
  `a` json default ('[1,2]'),
  `b` json default ('["a","it''s"]'),
  `c` json default ('[1.50, null]')
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
