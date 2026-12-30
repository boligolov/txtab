create table `Order_Line` (
  `Id` Int64,
  `Parent` Nullable(Int64) comment 'The line it belongs to'
) engine=MergeTree order by (`Id`);
-- data
