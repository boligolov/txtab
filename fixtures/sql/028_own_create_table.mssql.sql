create table [orders] (
  [id] bigint not null,
  primary key ([id])
);
create table [lines] (
  [order_id] bigint
);
-- data
alter table [lines] add foreign key ([order_id]) references [orders] ([id]);
