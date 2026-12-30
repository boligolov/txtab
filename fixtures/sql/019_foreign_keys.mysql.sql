create table `p` (
  `id` int not null,
  `x` int,
  `y` int,
  primary key (`id`),
  unique (`x`, `y`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `t` (
  `a` int,
  `c0` int,
  `c1` int,
  `c2` int,
  `c3` int,
  `c4` int
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
alter table `t` add constraint `fk_t_0` foreign key (`a`) references `p` (`id`);
alter table `t` add constraint `fk_t_1` foreign key (`c0`) references `p` (`id`);
alter table `t` add constraint `fk_t_2` foreign key (`c1`) references `p` (`id`) on delete restrict;
alter table `t` add constraint `fk_t_3` foreign key (`c2`) references `p` (`id`) on delete cascade;
alter table `t` add constraint `fk_t_4` foreign key (`c3`) references `p` (`id`) on delete set null;
alter table `t` add constraint `fk_t_5` foreign key (`c4`) references `p` (`id`);
