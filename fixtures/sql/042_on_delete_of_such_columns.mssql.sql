create table [p] (
  [id] int not null,
  [x] int,
  [y] int,
  primary key ([id])
);
create table [t00] (
  [k] int not null,
  [a] int not null,
  primary key ([k])
);
create table [t01] (
  [k] int not null,
  [a] int default 1 not null,
  primary key ([k])
);
create table [t10] (
  [k] int not null,
  [a] int not null,
  primary key ([k])
);
create table [t11] (
  [k] int not null,
  [a] int default 1 not null,
  primary key ([k])
);
create table [t20] (
  [k] int not null,
  [a] int not null,
  primary key ([k])
);
create table [t21] (
  [k] int not null,
  [a] int default 1 not null,
  primary key ([k])
);
create table [u] (
  [id] int identity(1,1) not null,
  primary key ([id])
);
-- data
create unique index [uq_p_0] on [p] ([x], [y]) where [x] is not null and [y] is not null;
alter table [t00] add foreign key ([a]) references [p] ([id]) on delete cascade;
alter table [t01] add foreign key ([a]) references [p] ([id]) on delete cascade;
alter table [t10] add foreign key ([a]) references [p] ([id]);
alter table [t11] add foreign key ([a]) references [p] ([id]);
alter table [t20] add foreign key ([a]) references [p] ([id]);
alter table [t21] add foreign key ([a]) references [p] ([id]) on delete set default;
alter table [u] add foreign key ([id]) references [p] ([id]);
