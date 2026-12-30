create table `Order_Line` (
  `Id` bigint auto_increment not null,
  `Parent` bigint comment 'The line it belongs to',
  primary key (`Id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
create index `ix_Order_Line_0` on `Order_Line` (`Parent`);
alter table `Order_Line` add constraint `fk_Order_Line_0` foreign key (`Parent`) references `Order_Line` (`Id`);
