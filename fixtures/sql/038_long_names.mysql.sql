create table `p` (
  `id` int not null,
  `x` int,
  `y` int,
  primary key (`id`),
  unique (`x`, `y`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `a_table_with_a_name_of_sixty_characters_for_the_generated_on` (
  `a` int auto_increment,
  `b` varchar(5) constraint `ck_a_table_with_a_name_of_sixty_characte_3a2fa306` check (`b` in ('x', 'y')),
  key (`a`),
  unique (`b`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
create index `ix_a_table_with_a_name_of_sixty_characte_7f1e1fff` on `a_table_with_a_name_of_sixty_characters_for_the_generated_on` (`a`, `b`);
alter table `a_table_with_a_name_of_sixty_characters_for_the_generated_on` add constraint `fk_a_table_with_a_name_of_sixty_characte_ee305b92` foreign key (`a`) references `p` (`id`);
