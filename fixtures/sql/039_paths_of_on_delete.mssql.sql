create table [p] (
  [id] int not null,
  [x] int,
  [y] int,
  primary key ([id])
);
create table [a] (
  [id] int not null,
  [p] int,
  [up] int,
  primary key ([id])
);
create table [b] (
  [id] int not null,
  [a] int,
  [p] int,
  primary key ([id])
);
-- data
create unique index [uq_p_0] on [p] ([x], [y]) where [x] is not null and [y] is not null;
alter table [a] add foreign key ([p]) references [p] ([id]) on delete cascade;
alter table [a] add foreign key ([up]) references [a] ([id]);
alter table [b] add foreign key ([a]) references [a] ([id]) on delete cascade;
alter table [b] add foreign key ([p]) references [p] ([id]);
