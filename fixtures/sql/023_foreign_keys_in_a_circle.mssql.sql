create table [a] (
  [id] int not null,
  [b] int,
  primary key ([id])
);
create table [b] (
  [id] int not null,
  [a] int,
  primary key ([id])
);
-- data
alter table [a] add foreign key ([b]) references [b] ([id]);
alter table [b] add foreign key ([a]) references [a] ([id]);
