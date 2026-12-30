create table [t] (
  [a] nvarchar(20),
  [b] nvarchar(max),
  [c] nvarchar(20),
  [d] int check ([d] >= 1),
  [e] nvarchar(max),
  [f] float,
  [g] varchar(200),
  [h] time(6) check ([h] >= N'08:00'),
  [i] int
);
-- data
