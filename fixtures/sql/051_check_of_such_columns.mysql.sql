create table `a` (
  `id` bigint auto_increment not null,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `b` (
  `x` bigint,
  `y` bigint,
  `z` bigint constraint `ck_b_z` check (`z` >= 1)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
alter table `b` add constraint `fk_b_0` foreign key (`x`) references `a` (`id`) on delete set null;
alter table `b` add constraint `fk_b_1` foreign key (`y`) references `a` (`id`) on update cascade;
alter table `b` add constraint `fk_b_2` foreign key (`z`) references `a` (`id`) on delete cascade;
