create table [p] (
  [id] int not null,
  [x] int,
  [y] int,
  primary key ([id])
);
create table [t] (
  [a] int,
  [c0] int,
  [c1] int,
  [c2] int,
  [c3] int,
  [c4] int
);
-- data
create unique index [uq_p_0] on [p] ([x], [y]) where [x] is not null and [y] is not null;
alter table [t] add foreign key ([a]) references [p] ([id]);
alter table [t] add foreign key ([c0]) references [p] ([id]);
alter table [t] add foreign key ([c1]) references [p] ([id]);
alter table [t] add foreign key ([c2]) references [p] ([id]) on delete cascade;
alter table [t] add foreign key ([c3]) references [p] ([id]);
alter table [t] add foreign key ([c4]) references [p] ([id]);
