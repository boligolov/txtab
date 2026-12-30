create table `t` (
  `id` int not null,
  `parent` int,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
alter table `t` add constraint `fk_t_0` foreign key (`parent`) references `t` (`id`);
