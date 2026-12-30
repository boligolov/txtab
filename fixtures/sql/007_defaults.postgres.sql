create table "t" (
  "a" varchar(40) default 'it''s \\ " #1',
  "b" integer default -5,
  "c" numeric(12,2) default 1.50,
  "d" double precision default 1e10,
  "e" boolean default true,
  "f" boolean default false,
  "g" date default '2026-01-02',
  "h" time default '03:04:05',
  "i" timestamp default '2026-01-02 03:04:05',
  "j" timestamptz default '2026-01-02 00:04:05+00:00',
  "k" uuid default '0f8fad5b-d9cb-469f-a165-70867728950e',
  "l" bytea default '\x00ff10',
  "m" varchar(9) default ''
);
-- data
