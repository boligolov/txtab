create table [t] (
  [i] int check ([i] >= -3 and [i] <= 7),
  [l] bigint not null check ([l] >= 1),
  [d] decimal(12,2) check ([d] <= 9.50),
  [f] real check ([f] >= cast(0.1 as real) and [f] <= cast(0.7 as real)),
  [g] float check ([g] >= 0.1),
  [day] date check ([day] >= '2026-01-01' and [day] <= '2026-12-31'),
  [at] datetime2(3) check ([at] >= '2026-01-01T00:00:00'),
  [moment] datetimeoffset(3) check ([moment] <= '2026-12-31T21:59:59.5+00:00'),
  [n] int check ([n] in (1, 2, 3) and [n] >= 2)
);
-- data
