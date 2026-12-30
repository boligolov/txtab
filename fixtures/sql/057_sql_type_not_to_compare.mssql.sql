create table [t] (
  [a] nvarchar(max) check (len(cast([a] as nvarchar(max)) collate Latin1_General_100_CI_AS_SC + N'x') - 1 <= 20),
  [b] int check ([b] >= 1),
  [c] real check ([c] >= cast(0.1 as real))
);
-- data
