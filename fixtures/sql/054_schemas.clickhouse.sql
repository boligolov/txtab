create database if not exists `shop`;
create table `shop`.`orders` (
  `id` Int64 comment 'Number',
  `client` Nullable(Int64)
) engine=MergeTree order by (`id`) comment 'Orders';
create database if not exists `archive`;
create table `archive`.`orders` (
  `id` Int64
) engine=MergeTree order by (`id`);
create table `notes` (
  `x` Nullable(Int32),
  `order` Nullable(Int64)
) engine=MergeTree order by tuple() comment 'Notes';
-- data
