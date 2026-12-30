create database if not exists `H R`;
create table `H R`.`a` (
  `id` Int32
) engine=MergeTree order by (`id`) comment 'O''Brien''s';
create database if not exists `O'Brien ы`;
create table `O'Brien ы`.`b` (
  `x` Nullable(Int32) comment 'It''s x'
) engine=MergeTree order by tuple();
-- data
