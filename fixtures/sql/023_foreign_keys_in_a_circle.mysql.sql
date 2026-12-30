create table `a` (
  `id` int not null,
  `b` int,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `b` (
  `id` int not null,
  `a` int,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
alter table `a` add constraint `fk_a_0` foreign key (`b`) references `b` (`id`);
alter table `b` add constraint `fk_b_0` foreign key (`a`) references `a` (`id`);
