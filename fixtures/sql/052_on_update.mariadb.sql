create table `a` (
  `id` bigint not null,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `b` (
  `x` bigint
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `c` (
  `x` bigint
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `d` (
  `x` bigint
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `e` (
  `x` bigint not null
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `f` (
  `x` bigint default 1
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `g` (
  `x` bigint
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
alter table `b` add constraint `fk_b_0` foreign key (`x`) references `a` (`id`) on update restrict;
alter table `c` add constraint `fk_c_0` foreign key (`x`) references `a` (`id`) on delete cascade on update cascade;
alter table `d` add constraint `fk_d_0` foreign key (`x`) references `a` (`id`) on update set null;
alter table `e` add constraint `fk_e_0` foreign key (`x`) references `a` (`id`);
alter table `f` add constraint `fk_f_0` foreign key (`x`) references `a` (`id`);
alter table `g` add constraint `fk_g_0` foreign key (`x`) references `a` (`id`);
