create table "t" (
  "a" varchar(40) default 'it''s \\ " #1',
  "b" integer default -5,
  "c" numeric(12,2) default 1.50,
  "d" real default 1e10,
  "e" boolean default 1,
  "f" boolean default 0,
  "g" text default '2026-01-02',
  "h" text default '03:04:05',
  "i" text default '2026-01-02 03:04:05',
  "j" text default '2026-01-02 00:04:05+00:00',
  "k" text default '0f8fad5b-d9cb-469f-a165-70867728950e',
  "l" blob default x'00ff10',
  "m" varchar(9) default ''
);
-- data
