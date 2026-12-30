create table "t" (
  "c_string" clob,
  "c_byte" number(3),
  "c_short" number(5),
  "c_int" number(10),
  "c_long" number(19),
  "c_decimal" number,
  "c_float" binary_float,
  "c_double" binary_double,
  "c_boolean" boolean,
  "c_date" date,
  "c_time" varchar2(18),
  "c_datetime" timestamp(6),
  "c_datetimetz" timestamp(6) with time zone,
  "c_uuid" varchar2(36),
  "c_json" clob,
  "c_binary" blob
);
-- data
