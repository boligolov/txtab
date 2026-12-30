create table "t" (
  "a" varchar2(40 char) default 'it''s \\ " #1',
  "b" number(10) default -5,
  "c" number(12,2) default 1.50,
  "d" binary_double default to_binary_double('1e10'),
  "e" boolean default true,
  "f" boolean default false,
  "g" date default date '2026-01-02',
  "h" varchar2(18) default '03:04:05',
  "i" timestamp(6) default timestamp '2026-01-02 03:04:05',
  "j" timestamp(6) with time zone default timestamp '2026-01-02 00:04:05 +00:00',
  "k" varchar2(36) default '0f8fad5b-d9cb-469f-a165-70867728950e',
  "l" raw(4) default hextoraw('00ff10'),
  "m" varchar2(9 char) default ''
);
-- data
