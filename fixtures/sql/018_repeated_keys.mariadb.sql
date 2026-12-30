create table `t` (
  `a` int not null,
  `b` int,
  primary key (`a`),
  unique (`b`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
create index `ix_t_0` on `t` (`a`);
create index `ix_t_1` on `t` (`b`);
create index `ix_t_2` on `t` (`b`);
