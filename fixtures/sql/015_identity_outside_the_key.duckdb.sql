create sequence "seq_t_n" start with 1;
create table "t" (
  "code" varchar(5) not null,
  "n" integer default nextval('"seq_t_n"'),
  primary key ("code")
);
-- data
