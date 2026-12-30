create table `t` (
  `a` varchar(255) not null,
  `b` varchar(50),
  `c` datetime(6),
  `d` varchar(255),
  primary key (`a`),
  unique (`b`, `c`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
create index `ix_t_0` on `t` (`d`);
