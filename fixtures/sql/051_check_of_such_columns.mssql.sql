create table [a] (
  [id] bigint identity(1,1) not null check ([id] >= 1),
  primary key ([id])
);
create table [b] (
  [x] bigint check ([x] in (1, 2)),
  [y] bigint check ([y] >= 1),
  [z] bigint check ([z] >= 1)
);
-- data
alter table [b] add foreign key ([x]) references [a] ([id]) on delete set null;
alter table [b] add foreign key ([y]) references [a] ([id]) on update cascade;
alter table [b] add foreign key ([z]) references [a] ([id]);
