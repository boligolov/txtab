create schema if not exists "H R";
create sequence "H R"."seq_a_id" start with 1;
create table "H R"."a" (
  "id" integer default nextval('"H R"."seq_a_id"') not null,
  primary key ("id")
);
create schema if not exists "O'Brien ы";
create table "O'Brien ы"."b" (
  "x" integer
);
-- data
comment on table "H R"."a" is 'O''Brien''s';
comment on column "O'Brien ы"."b"."x" is 'It''s x';
