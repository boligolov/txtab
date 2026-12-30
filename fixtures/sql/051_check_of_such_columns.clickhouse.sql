create table `a` (
  `id` Int64
) engine=MergeTree order by (`id`);
create table `b` (
  `x` Nullable(Int64),
  `y` Nullable(Int64),
  `z` Nullable(Int64)
) engine=MergeTree order by tuple();
-- data
alter table `a` add constraint `ck_a_id` check (`id` >= 1);
alter table `b` add constraint `ck_b_x` check (`x` is null or (`x` in (1, 2)));
alter table `b` add constraint `ck_b_y` check (`y` is null or (`y` >= 1));
alter table `b` add constraint `ck_b_z` check (`z` is null or (`z` >= 1));
