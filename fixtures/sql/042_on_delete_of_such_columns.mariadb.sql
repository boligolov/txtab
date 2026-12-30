create table `p` (
  `id` int not null,
  `x` int,
  `y` int,
  primary key (`id`),
  unique (`x`, `y`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `t00` (
  `k` int not null,
  `a` int not null,
  primary key (`k`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `t01` (
  `k` int not null,
  `a` int default 1 not null,
  primary key (`k`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `t10` (
  `k` int not null,
  `a` int not null,
  primary key (`k`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `t11` (
  `k` int not null,
  `a` int default 1 not null,
  primary key (`k`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `t20` (
  `k` int not null,
  `a` int not null,
  primary key (`k`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `t21` (
  `k` int not null,
  `a` int default 1 not null,
  primary key (`k`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `u` (
  `id` int auto_increment not null,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
alter table `t00` add constraint `fk_t00_0` foreign key (`a`) references `p` (`id`) on delete cascade;
alter table `t01` add constraint `fk_t01_0` foreign key (`a`) references `p` (`id`) on delete cascade;
alter table `t10` add constraint `fk_t10_0` foreign key (`a`) references `p` (`id`);
alter table `t11` add constraint `fk_t11_0` foreign key (`a`) references `p` (`id`);
alter table `t20` add constraint `fk_t20_0` foreign key (`a`) references `p` (`id`);
alter table `t21` add constraint `fk_t21_0` foreign key (`a`) references `p` (`id`);
alter table `u` add constraint `fk_u_0` foreign key (`id`) references `p` (`id`) on delete cascade;
