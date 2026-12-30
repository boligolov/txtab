create table [t] (
  [a] nvarchar(max) not null,
  [b] varbinary(255),
  [c] nvarchar(max),
  [d] nvarchar(2000),
  [e] int
);
-- data
create unique index [uq_t_0] on [t] ([b]) where [b] is not null;
create index [ix_t_0] on [t] ([d], [e]);
