create table [t] (
  [a] int not null,
  [b] int not null,
  [c] int,
  [d] int not null,
  primary key ([a], [b]),
  unique ([d])
);
-- data
create unique index [uq_t_0] on [t] ([c], [d]) where [c] is not null and [d] is not null;
create unique index [uq_t_2] on [t] ([c]) where [c] is not null;
create index [ix_t_0] on [t] ([d], [a]);
create index [ix_t_1] on [t] ([c]);
