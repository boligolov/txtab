create table `t` (
  `a` int not null,
  `b` int not null,
  `c` int,
  `d` int not null,
  primary key (`a`, `b`),
  unique (`c`, `d`),
  unique (`d`),
  unique (`c`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
create index `ix_t_0` on `t` (`d`, `a`);
create index `ix_t_1` on `t` (`c`);
