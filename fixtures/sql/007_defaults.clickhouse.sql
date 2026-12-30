create table `t` (
  `a` Nullable(String) default 'it''s \\\\ " #1',
  `b` Nullable(Int32) default -5,
  `c` Nullable(Decimal(12,2)) default 1.50,
  `d` Nullable(Float64) default 1e10,
  `e` Nullable(Bool) default true,
  `f` Nullable(Bool) default false,
  `g` Nullable(Date32) default '2026-01-02',
  `h` Nullable(String) default '03:04:05',
  `i` Nullable(DateTime64(6,'UTC')) default '2026-01-02 03:04:05',
  `j` Nullable(DateTime64(6,'UTC')) default '2026-01-02 00:04:05',
  `k` Nullable(UUID) default '0f8fad5b-d9cb-469f-a165-70867728950e',
  `l` Nullable(String) default unhex('00ff10'),
  `m` Nullable(String) default ''
) engine=MergeTree order by tuple();
-- data
