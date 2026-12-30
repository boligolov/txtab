create table `order items` (
  `Item No` Int64,
  `Unit Price` Nullable(Decimal(12,2)) comment 'Without VAT',
  `Status` Nullable(String),
  `Part Of` Nullable(Int64),
  `product` Nullable(Int64)
) engine=MergeTree order by (`Item No`) comment 'Lines of orders';
create table `Products` (
  `Product No` Int64
) engine=MergeTree order by (`Product No`);
-- data
alter table `order items` add constraint `ck_order_items_price` check (`Unit Price` is null or (`Unit Price` >= 0));
alter table `order items` add constraint `ck_order_items_status` check (`Status` is null or (`Status` in ('new', 'done')));
