create table [p] (
  [id] int not null,
  [x] int,
  [y] int,
  primary key ([id])
);
create table [t] (
  [a] int,
  [b] int
);
-- data
create unique index [uq_p_0] on [p] ([x], [y]) where [x] is not null and [y] is not null;
