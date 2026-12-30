create table `orders` (
  `id` Int64
) engine=MergeTree order by (`id`);
create table `lines` (
  `order_id` Nullable(Int64)
) engine=MergeTree order by tuple();
-- data
