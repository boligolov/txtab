create table "t" (
  "a" timestamptz default current_timestamp,
  "b" date default current_date,
  "c" uuid default gen_random_uuid(),
  "d" timestamp(3) default current_timestamp
);
-- data
