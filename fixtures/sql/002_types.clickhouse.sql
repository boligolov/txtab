create table `t` (
  `c_string` Nullable(String),
  `c_byte` Nullable(Int8),
  `c_short` Nullable(Int16),
  `c_int` Nullable(Int32),
  `c_long` Nullable(Int64),
  `c_decimal` Nullable(Decimal(38,10)),
  `c_float` Nullable(Float32),
  `c_double` Nullable(Float64),
  `c_boolean` Nullable(Bool),
  `c_date` Nullable(Date32),
  `c_time` Nullable(String),
  `c_datetime` Nullable(DateTime64(6,'UTC')),
  `c_datetimetz` Nullable(DateTime64(6,'UTC')),
  `c_uuid` Nullable(UUID),
  `c_json` Nullable(String),
  `c_binary` Nullable(String)
) engine=MergeTree order by tuple();
-- data
