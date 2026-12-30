create table [t] (
  [a] int not null,
  [b] int,
  primary key ([a])
);
-- data
create unique index [uq_t_0] on [t] ([b]) where [b] is not null;
create index [ix_t_0] on [t] ([a]);
create index [ix_t_1] on [t] ([b]);
create index [ix_t_2] on [t] ([b]);
