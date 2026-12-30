create table "p" (
  "id" integer not null,
  "x" integer,
  "y" integer,
  primary key ("id"),
  unique ("x", "y")
);
create table "a_table_with_a_name_of_sixty_characters_for_the_generated_on" (
  "a" integer,
  "b" varchar(5) check ("b" in ('x', 'y')),
  unique ("b"),
  foreign key ("a") references "p" ("id")
);
-- data
create index "ix_a_table_with_a_name_of_sixty_characte_7f1e1fff" on "a_table_with_a_name_of_sixty_characters_for_the_generated_on" ("a", "b");
