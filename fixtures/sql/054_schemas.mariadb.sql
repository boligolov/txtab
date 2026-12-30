create database if not exists `shop`;
create table `shop`.`orders` (
  `id` bigint auto_increment not null comment 'Number',
  `client` bigint,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin comment='Orders';
create database if not exists `archive`;
create table `archive`.`orders` (
  `id` bigint not null,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `notes` (
  `x` int,
  `order` bigint
) default charset=utf8mb4 collate=utf8mb4_bin comment='Notes';
-- data
create index `ix_orders_0` on `shop`.`orders` (`client`);
alter table `archive`.`orders` add constraint `fk_old_orders_0` foreign key (`id`) references `shop`.`orders` (`id`);
alter table `notes` add constraint `fk_notes_0` foreign key (`order`) references `archive`.`orders` (`id`);
