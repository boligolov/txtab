create table "t" (
  "a" timestamptz default current_timestamp,
  "b" date default current_date,
  "c" uuid default uuid(),
  "d" timestamp default current_timestamp
);
-- data
