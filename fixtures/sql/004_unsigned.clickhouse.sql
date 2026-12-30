create table `t` (
  `c_byte` Nullable(UInt8),
  `c_short` Nullable(UInt16),
  `c_int` Nullable(UInt32),
  `c_long` Nullable(UInt64),
  `c_string` Nullable(String)
) engine=MergeTree order by tuple();
-- data
