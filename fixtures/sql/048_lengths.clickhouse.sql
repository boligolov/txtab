create table `t` (
  `a` Nullable(String),
  `b` Nullable(String),
  `c` Nullable(String)
) engine=MergeTree order by tuple();
-- data
alter table `t` add constraint `ck_t_a` check (`a` is null or (lengthUTF8(`a`) >= 2 and lengthUTF8(`a`) <= 3));
alter table `t` add constraint `ck_t_b` check (`b` is null or (lengthUTF8(`b`) <= 5000));
alter table `t` add constraint `ck_t_c` check (`c` is null or (`c` in ('new', 'done') and lengthUTF8(`c`) >= 1));
