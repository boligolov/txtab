CREATE TABLE p (id int UNIQUE, n int);
create table "t" (
  "a" integer
);
-- data
alter table "t" add foreign key ("a") references "p" ("id");
