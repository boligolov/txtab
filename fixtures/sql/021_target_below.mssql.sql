create table [t] (
  [a] int
);
create table [p] (
  [id] int not null,
  [x] int,
  [y] int,
  primary key ([id])
);
-- data
create unique index [uq_p_0] on [p] ([x], [y]) where [x] is not null and [y] is not null;
alter table [t] add foreign key ([a]) references [p] ([id]);
