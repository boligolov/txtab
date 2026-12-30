create table [t] (
  [a] datetimeoffset(6) default sysutcdatetime(),
  [b] date default cast(getutcdate() as date),
  [c] uniqueidentifier default newid(),
  [d] datetime2(3) default sysutcdatetime()
);
-- data
