create table [t] (
  [a] char(10) default N'10.0.0.1',
  [b] nvarchar(9) check ([b] in (N'x', N'y')),
  [c] int
);
-- data
