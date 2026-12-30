create table [Order_Line] (
  [Id] bigint identity(1,1) not null,
  [Parent] bigint,
  primary key ([Id])
);
-- data
exec sp_addextendedproperty 'MS_Description', N'The line it belongs to', 'schema', N'dbo', 'table', N'Order_Line', 'column', N'Parent';
create index [ix_Order_Line_0] on [Order_Line] ([Parent]);
alter table [Order_Line] add foreign key ([Parent]) references [Order_Line] ([Id]);
