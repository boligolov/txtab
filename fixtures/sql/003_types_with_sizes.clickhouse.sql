create table `t` (
  `c0` Nullable(String),
  `c1` Nullable(String),
  `c2` Nullable(String),
  `c3` Nullable(String),
  `c4` Nullable(Decimal(5,0)),
  `c5` Nullable(Decimal(12,2)),
  `c6` Nullable(Decimal(38,38)),
  `c7` Nullable(String),
  `c8` Nullable(String),
  `c9` Nullable(DateTime64(0,'UTC')),
  `c10` Nullable(DateTime64(6,'UTC')),
  `c11` Nullable(DateTime64(0,'UTC')),
  `c12` Nullable(DateTime64(3,'UTC')),
  `c13` Nullable(String),
  `c14` Nullable(String),
  `c15` Nullable(String)
) engine=MergeTree order by tuple();
-- data
