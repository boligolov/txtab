create table [t] (
  [id] int not null,
  [parent] int,
  primary key ([id])
);
-- data
alter table [t] add foreign key ([parent]) references [t] ([id]);
