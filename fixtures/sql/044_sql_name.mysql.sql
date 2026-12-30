create table `order items` (
  `Item No` bigint auto_increment not null,
  `Unit Price` decimal(12,2) comment 'Without VAT' constraint `ck_order_items_price` check (`Unit Price` >= 0),
  `Status` varchar(10) constraint `ck_order_items_status` check (`Status` in ('new', 'done')),
  `Part Of` bigint,
  `product` bigint,
  primary key (`Item No`),
  unique (`Unit Price`, `Status`)
) default charset=utf8mb4 collate=utf8mb4_bin comment='Lines of orders';
create table `Products` (
  `Product No` bigint not null,
  primary key (`Product No`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
create index `ix_order_items_0` on `order items` (`Part Of`);
alter table `order items` add constraint `fk_order_items_0` foreign key (`Part Of`) references `order items` (`Item No`);
alter table `order items` add constraint `fk_order_items_1` foreign key (`product`) references `Products` (`Product No`);
