create table "t" (
  "a" timestamp(6) with time zone default current_timestamp,
  "b" date default trunc(current_date),
  "c" varchar2(36),
  "d" timestamp(3) default current_timestamp
);
-- data
