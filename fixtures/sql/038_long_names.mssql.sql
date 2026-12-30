create table [p] (
  [id] int not null,
  [x] int,
  [y] int,
  primary key ([id])
);
create table [a_table_with_a_name_of_sixty_characters_for_the_generated_on] (
  [a] int identity(1,1),
  [b] nvarchar(5) check ([b] in (N'x', N'y'))
);
-- data
create unique index [uq_p_0] on [p] ([x], [y]) where [x] is not null and [y] is not null;
create unique index [uq_a_table_with_a_name_of_sixty_characte_7ac37973] on [a_table_with_a_name_of_sixty_characters_for_the_generated_on] ([b]) where [b] is not null;
create index [ix_a_table_with_a_name_of_sixty_characte_7f1e1fff] on [a_table_with_a_name_of_sixty_characters_for_the_generated_on] ([a], [b]);
alter table [a_table_with_a_name_of_sixty_characters_for_the_generated_on] add foreign key ([a]) references [p] ([id]);
