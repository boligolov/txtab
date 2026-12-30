create table `orders` (
  `id` bigint not null,
  primary key (`id`)
) default charset=utf8mb4 collate=utf8mb4_bin;
create table `lines` (
  `order_id` bigint
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
alter table `lines` add constraint `fk_lines_0` foreign key (`order_id`) references `orders` (`id`);
