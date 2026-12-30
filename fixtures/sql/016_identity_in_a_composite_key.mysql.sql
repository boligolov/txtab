create table `t` (
  `shop` int not null,
  `n` int auto_increment not null,
  key (`n`),
  primary key (`shop`, `n`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
