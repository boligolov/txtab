create table [t] (
  [a] nvarchar(255) not null,
  [b] nvarchar(50),
  [c] datetimeoffset(6),
  [d] nvarchar(255),
  primary key ([a])
);
-- data
create unique index [uq_t_0] on [t] ([b], [c]) where [b] is not null and [c] is not null;
create index [ix_t_0] on [t] ([d]);
