create table `p` (
  `id` int not null,
  `x` int,
  `y` int,
  primary key (`id`),
  unique (`x`, `y`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `t` (
  `a` int
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
