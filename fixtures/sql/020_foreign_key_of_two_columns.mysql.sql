create table `p` (
  `id` int not null,
  `x` int,
  `y` int,
  primary key (`id`),
  unique (`x`, `y`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `t` (
  `a` int,
  `b` int
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
alter table `t` add constraint `fk_t_0` foreign key (`a`, `b`) references `p` (`x`, `y`);
