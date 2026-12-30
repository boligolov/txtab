if schema_id(N'H R') is null exec(N'create schema ' + N'[H R]');
create table [H R].[a] (
  [id] int identity(1,1) not null,
  primary key ([id])
);
if schema_id(N'O''Brien ы') is null exec(N'create schema ' + N'[O''Brien ы]');
create table [O'Brien ы].[b] (
  [x] int
);
-- data
exec sp_addextendedproperty 'MS_Description', N'O''Brien''s', 'schema', N'H R', 'table', N'a';
exec sp_addextendedproperty 'MS_Description', N'It''s x', 'schema', N'O''Brien ы', 'table', N'b', 'column', N'x';
