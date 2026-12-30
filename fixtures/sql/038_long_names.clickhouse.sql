create table `p` (
  `id` Int32,
  `x` Nullable(Int32),
  `y` Nullable(Int32)
) engine=MergeTree order by (`id`);
create table `a_table_with_a_name_of_sixty_characters_for_the_generated_on` (
  `a` Nullable(Int32),
  `b` Nullable(String)
) engine=MergeTree order by tuple();
-- data
alter table `a_table_with_a_name_of_sixty_characters_for_the_generated_on` add constraint `ck_a_table_with_a_name_of_sixty_characte_3a2fa306` check (`b` is null or (`b` in ('x', 'y')));
