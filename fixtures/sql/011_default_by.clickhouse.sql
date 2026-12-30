create table `t` (
  `a` Nullable(DateTime64(6,'UTC')) default now64(6),
  `b` Nullable(Date32) default today(),
  `c` Nullable(UUID) default generateUUIDv4(),
  `d` Nullable(DateTime64(3,'UTC')) default now64(6)
) engine=MergeTree order by tuple();
-- data
