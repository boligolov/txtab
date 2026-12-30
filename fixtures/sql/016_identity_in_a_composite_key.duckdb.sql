create sequence "seq_t_n" start with 1;
create table "t" (
  "shop" integer not null,
  "n" integer default nextval('"seq_t_n"') not null,
  primary key ("shop", "n")
);
-- data
