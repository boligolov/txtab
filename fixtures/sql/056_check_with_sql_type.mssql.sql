create table [t] (
  [a] smallint check ([a] >= 1 and [a] <= 5),
  [b] numeric(20,4) check ([b] >= 0.5),
  [c] varchar(3) check ([c] in (N'x', N'yy') and len(cast([c] as nvarchar(max)) collate Latin1_General_100_CI_AS_SC + N'x') - 1 <= 3),
  [d] date check ([d] >= '2020-01-01'),
  [e] datetime2(0) check ([e] <= '2030-01-01T00:00:00'),
  [f] float check ([f] <= 9)
);
-- data
