create table `orders` (
  `id` Int64,
  `status` String default 'new',
  `amount` Nullable(Decimal(12,2)),
  `placed` Nullable(DateTime64(6,'UTC')) default now64(6)
) engine=MergeTree order by (`id`) comment 'Orders of the shop';
-- data
