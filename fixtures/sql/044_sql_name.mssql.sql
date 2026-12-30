create table [order items] (
  [Item No] bigint identity(1,1) not null,
  [Unit Price] decimal(12,2) check ([Unit Price] >= 0),
  [Status] nvarchar(10) check ([Status] in (N'new', N'done')),
  [Part Of] bigint,
  [product] bigint,
  primary key ([Item No])
);
create table [Products] (
  [Product No] bigint not null,
  primary key ([Product No])
);
-- data
exec sp_addextendedproperty 'MS_Description', N'Without VAT', 'schema', N'dbo', 'table', N'order items', 'column', N'Unit Price';
create unique index [uq_order_items_0] on [order items] ([Unit Price], [Status]) where [Unit Price] is not null and [Status] is not null;
create index [ix_order_items_0] on [order items] ([Part Of]);
exec sp_addextendedproperty 'MS_Description', N'Lines of orders', 'schema', N'dbo', 'table', N'order items';
alter table [order items] add foreign key ([Part Of]) references [order items] ([Item No]);
alter table [order items] add foreign key ([product]) references [Products] ([Product No]);
