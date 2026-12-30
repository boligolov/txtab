# Columns

```
# column name=amount type=decimal unit=USD description="Order total, VAT included"
```

Describe the columns that need it and skip the rest. A `# column` line finds its column by name, so the order of the lines doesn't matter.

| Key | What it says |
| --- | --- |
| `name` | The column's name in the header row |
| `title` | The header text, when it isn't a simple name |
| `index` | The column's position, counting from zero, when there is [no header row](#no-header-row) |
| `description` | What the column means, in your words |
| `type` | What kind of values it has |
| `unit` | Unit or currency |
| `required`, `unique`, `enum` | What the values may be, see [below](#what-values-may-be) |
| `codelist` | The code system of the values: `codelist=ISO-3166-1-alpha-2` |
| `references` | The table these values point at, see [Tables](tables.md#keys) |

A `name` has Latin letters, digits and underscores, so that every database and language accepts it. If the header says something else, put that in `title`:

```
# texttables=1
# column name=amount title="Сумма, руб." type=decimal unit=RUB
id;Сумма, руб.
1;1500.00
```

## No header row

If the first row is already data, say `header=0` on the `# table` line. There are no names to find a column by, so every `# column` line needs its position, counting from zero:

```
# texttables=1
# table name=orders header=0
# column index=0 name=id type=long
# column index=1 name=amount type=decimal unit=USD
1;500.00
2;550.50
```

## Types

| Type | Written as |
| --- | --- |
| `string` | Any text |
| `byte`, `short`, `int`, `long` | Whole numbers of 8, 16, 32 and 64 bits; with `unsigned=1`, without negative ones |
| `decimal` | Exact numbers such as money: `1234.50` |
| `float`, `double` | Measurements and other approximate numbers |
| `boolean` | `true`, `false`, `1`, `0` |
| `date`, `time` | `2026-11-01`, `14:30:00` |
| `datetime` | What the clock on the wall shows: `2026-11-01T14:30:00` |
| `datetimetz` | A moment, with its offset from UTC: `2026-11-01T14:30:00Z`, `2026-11-01T16:30:00+02:00` |
| `uuid`, `json`, `binary` | A UUID; JSON; Base64 |

Say how large values get, if you know: `decimal(12,2)` has 12 digits, two of them after the point, and `string(200)` has up to 200 characters. A list in one field is a type with `[]`: `type=string[]` has values like `["new","urgent"]`.

A type also settles what looks ambiguous: with `type=string`, `01720` is a ZIP code and not the number 1720.

If the column uses other words for true and false, list them. Repeat the key for each word:

```
# column name=paid type=boolean true=Y true=1 true=OK false=N false=0
```

Your list replaces the usual one: here `true` is no longer a value. `Y` and `y` are different words, so list both if you have both.

Dates like `31.12.2026` and numbers like `1 234,56` are covered in [other notations](values.md#other-notations).

## What values may be

```
# column name=id type=long identity=1
# column name=status type=string(20) required=1 default=new enum="new|paid|cancelled"
# column name=placed type=datetimetz default-by=now
```

| Key | Meaning |
| --- | --- |
| `required=1` | Always has a value |
| `unique=1` | No value repeats |
| `enum` | The only values allowed, separated by `\|` |
| `default` | What a database puts into a new record; never filled in when reading |
| `default-by` | The same, but computed: `now`, `today` or `uuid` |
| `identity=1` | The database numbers new records |

With types, sizes and these keys the description is enough to create the table in a database. If a database has a type of its own, name it as well: `type=string sql-type="postgres inet"`. If the column has another name there, one that is no simple name, add it: `name=unit_price sql-name="Unit Price"`.

A wrong value doesn't make the file unreadable. A program that checks files reports it. Bounds and patterns: [allowed values](values.md).

## What codes mean

```
# column name=status type=byte enum=1|2|9
# value col=status 1 New
# value col=status 2 In progress
# value col=status 9 Closed
```

One line for each code: the column, the value, and its meaning in your words. The data keeps the codes; a program can show the words. If the value has spaces, quote it: `# value col=status "in progress" Being packed`.

## Units and money

| You write | It means |
| --- | --- |
| `unit=kg`, `unit=%` | A unit of measurement |
| `unit=USD` | Money in US dollars; any three-letter currency code |
| `unit=EUR/kg` | Euros per kilogram |
| `unit=@cur` | The unit is in column `cur`, for each record |

The last one is for tables with several currencies:

```
# texttables=1
# column name=amount type=decimal unit=@cur
# column name=cur type=string
amount;cur
12.50;EUR
99.00;USD
```

Programs must not add euros to dollars: they group by `cur` first.

## Empty values

An empty number or date means "no value". An empty text is just that, an empty text, unless you say otherwise:

| You write | An empty field is |
| --- | --- |
| `type=date`, `type=int` and so on | no value |
| `type=string`, or no type | an empty text |
| `type=string null=""` | no value |

`null=` works for any other word too, for the whole file or for one column, and may repeat:

```
# texttables=1 null="" null=NULL
# column name=closed type=date null=9999-12-31
id;closed;comment
1;NULL;
2;9999-12-31;paid
```

Both dates here have no value, and so does the first comment. If a column has both empty texts and missing ones, give the missing ones a marker, usually `null=\N`.

## Line breaks in values

One record is one line. A column whose texts have line breaks writes them as `\n` and says so:

```
# texttables=1
# column name=comment type=string escape=backslash
id;comment
1;First line\nSecond line
```
