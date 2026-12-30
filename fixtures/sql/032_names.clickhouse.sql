create table `order` (
  `select` Nullable(Int32),
  `Mixed` Nullable(Int32),
  `a "b" ``c`` [d]` Nullable(String)
) engine=MergeTree order by tuple();
-- data
