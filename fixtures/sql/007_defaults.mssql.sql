create table [t] (
  [a] nvarchar(40) default N'it''s \\ " #1',
  [b] int default -5,
  [c] decimal(12,2) default 1.50,
  [d] float default 1e10,
  [e] bit default 1,
  [f] bit default 0,
  [g] date default '2026-01-02',
  [h] time(6) default N'03:04:05',
  [i] datetime2(6) default '2026-01-02T03:04:05',
  [j] datetimeoffset(6) default '2026-01-02T00:04:05+00:00',
  [k] uniqueidentifier default N'0f8fad5b-d9cb-469f-a165-70867728950e',
  [l] varbinary(4) default 0x00ff10,
  [m] nvarchar(9) default N''
);
-- data
