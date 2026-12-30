create table [t] (
  [a] nvarchar(20) check (len(cast([a] as nvarchar(max)) collate Latin1_General_100_CI_AS_SC + N'x') - 1 >= 2 and len(cast([a] as nvarchar(max)) collate Latin1_General_100_CI_AS_SC + N'x') - 1 <= 3),
  [b] nvarchar(max) check (len(cast([b] as nvarchar(max)) collate Latin1_General_100_CI_AS_SC + N'x') - 1 <= 5000),
  [c] nvarchar(10) check ([c] in (N'new', N'done') and len(cast([c] as nvarchar(max)) collate Latin1_General_100_CI_AS_SC + N'x') - 1 >= 1)
);
-- data
