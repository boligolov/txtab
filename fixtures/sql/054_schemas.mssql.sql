if schema_id(N'shop') is null exec(N'create schema ' + N'[shop]');
create table [shop].[orders] (
  [id] bigint identity(1,1) not null,
  [client] bigint,
  primary key ([id])
);
if schema_id(N'archive') is null exec(N'create schema ' + N'[archive]');
create table [archive].[orders] (
  [id] bigint not null,
  primary key ([id])
);
create table [notes] (
  [x] int,
  [order] bigint
);
-- data
exec sp_addextendedproperty 'MS_Description', N'Number', 'schema', N'shop', 'table', N'orders', 'column', N'id';
create index [ix_orders_0] on [shop].[orders] ([client]);
exec sp_addextendedproperty 'MS_Description', N'Orders', 'schema', N'shop', 'table', N'orders';
exec sp_addextendedproperty 'MS_Description', N'Notes', 'schema', N'dbo', 'table', N'notes';
alter table [archive].[orders] add foreign key ([id]) references [shop].[orders] ([id]);
alter table [notes] add foreign key ([order]) references [archive].[orders] ([id]);
