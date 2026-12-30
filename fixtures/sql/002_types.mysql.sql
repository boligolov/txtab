create table `t` (
  `c_string` longtext,
  `c_byte` tinyint,
  `c_short` smallint,
  `c_int` int,
  `c_long` bigint,
  `c_decimal` decimal(65,30),
  `c_float` float,
  `c_double` double,
  `c_boolean` boolean,
  `c_date` date,
  `c_time` time(6),
  `c_datetime` datetime(6),
  `c_datetimetz` datetime(6),
  `c_uuid` char(36),
  `c_json` json,
  `c_binary` longblob
) default charset=utf8mb4 collate=utf8mb4_bin;
-- data
