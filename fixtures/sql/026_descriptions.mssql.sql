create table [t] (
  [a] int,
  [b] int
);
-- data
exec sp_addextendedproperty 'MS_Description', N'Сумма, it''s', 'schema', N'dbo', 'table', N't', 'column', N'a';
exec sp_addextendedproperty 'MS_Description', N'It''s a "test" \ #1', 'schema', N'dbo', 'table', N't';
