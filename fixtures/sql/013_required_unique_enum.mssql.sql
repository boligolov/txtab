create table [t] (
  [a] int not null,
  [b] int,
  [c] nvarchar(20) not null,
  [d] nvarchar(20) check ([d] in (N'new', N'it''s')),
  [e] smallint check ([e] in (1, 2, 9)),
  [f] nvarchar(255) check ([f] in (N'a', N'b')),
  [g] nvarchar(max),
  unique ([c])
);
-- data
create unique index [uq_t_0] on [t] ([b]) where [b] is not null;
