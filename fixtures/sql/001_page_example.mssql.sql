create table [orders] (
  [id] bigint identity(1,1) not null,
  [status] nvarchar(20) default N'new' not null,
  [amount] decimal(12,2),
  [placed] datetimeoffset(6) default sysutcdatetime(),
  primary key ([id])
);
-- data
exec sp_addextendedproperty 'MS_Description', N'Orders of the shop', 'schema', N'dbo', 'table', N'orders';
