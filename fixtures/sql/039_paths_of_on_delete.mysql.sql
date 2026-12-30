create table `p` (
  `id` int not null,
  `x` int,
  `y` int,
  primary key (`id`),
  unique (`x`, `y`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `a` (
  `id` int not null,
  `p` int,
  `up` int,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `b` (
  `id` int not null,
  `a` int,
  `p` int,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
alter table `a` add constraint `fk_a_0` foreign key (`p`) references `p` (`id`) on delete cascade;
alter table `a` add constraint `fk_a_1` foreign key (`up`) references `a` (`id`) on delete set null;
alter table `b` add constraint `fk_b_0` foreign key (`a`) references `a` (`id`) on delete cascade;
alter table `b` add constraint `fk_b_1` foreign key (`p`) references `p` (`id`) on delete cascade;
