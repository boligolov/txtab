create table [t] (
  [c_string] nvarchar(max),
  [c_byte] smallint,
  [c_short] smallint,
  [c_int] int,
  [c_long] bigint,
  [c_decimal] decimal(38,10),
  [c_float] real,
  [c_double] float,
  [c_boolean] bit,
  [c_date] date,
  [c_time] time(6),
  [c_datetime] datetime2(6),
  [c_datetimetz] datetimeoffset(6),
  [c_uuid] uniqueidentifier,
  [c_json] nvarchar(max),
  [c_binary] varbinary(max)
);
-- data
