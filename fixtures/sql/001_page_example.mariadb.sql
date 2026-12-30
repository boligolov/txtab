create table `orders` (
  `id` bigint auto_increment not null,
  `status` varchar(20) default 'new' not null,
  `amount` decimal(12,2),
  `placed` datetime(6) default current_timestamp(6),
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin comment='Orders of the shop';
-- data
