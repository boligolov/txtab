create table `t` (
  `a` Nullable(Int32) comment 'Сумма, it''s',
  `b` Nullable(Int32)
) engine=MergeTree order by tuple() comment 'It''s a "test" \\ #1';
-- data
