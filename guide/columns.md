# Columns

```
# column name=amount type=decimal unit=USD description="Order total, VAT included"
```

Describe the columns that need it and skip the rest. A `# column` line finds its column by name, so the order of the lines doesn't matter.

| Key | What it says |
| --- | --- |
| `name` | The column's name in the header row |
| `title` | The header text, when it isn't a simple name |
| `description` | What the column means, in your words |
| `type` | What kind of values it has |
| `unit` | Unit or currency |
| `codelist` | The code system of the values: `codelist=ISO-3166-1-alpha-2` |
| `references` | The table these values point at, see [Tables](tables.md#keys) |

A `name` has Latin letters, digits and underscores, so that every database and language accepts it. If the header says something else, put that in `title`:

```
# texttables=1
# column name=amount title="Сумма, руб." type=decimal unit=RUB
id;Сумма, руб.
1;1500.00
```

## Types

| Type | Written as |
| --- | --- |
| `string` | Any text |
| `int`, `long` | Whole numbers, 32 and 64 bits |
| `decimal` | Exact numbers such as money: `1234.50` |
| `float`, `double` | Measurements and other approximate numbers |
| `boolean` | `true`, `false`, `1`, `0` |
| `date`, `time`, `datetime` | `2026-11-01`, `14:30:00`, `2026-11-01T14:30:00Z` |
| `uuid`, `binary` | A UUID; Base64 |

A type also settles what looks ambiguous: with `type=string`, `01720` is a ZIP code and not the number 1720.

If the column uses other words for true and false, list them: `type=boolean true=Y false=N`. Dates like `31.12.2026` and numbers like `1 234,56` are covered in [other notations](values.md#other-notations).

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

An empty field means "no value". If the data has another way to say it, name it, for the whole file or for one column:

```
# texttables=1 null=NULL
# column name=closed type=date null=9999-12-31
id;closed
1;NULL
2;9999-12-31
```

Both dates here are empty.

## Line breaks in values

One record is one line. A column whose texts have line breaks writes them as `\n` and says so:

```
# texttables=1
# column name=comment type=string escape=backslash
id;comment
1;First line\nSecond line
```
