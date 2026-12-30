// The libraries of /libraries/. None is in a package registry yet: when one is, change its `install`.
export interface Library {
  id: string;
  name: string;
  repo: string;
  /** What it needs to run or to build. */
  needs: string;
  /** What the values of the data are. */
  values: string;
  install: string;
  /** Reads orders.txtab, says whether it is as described, and gives the unit and the values of a column. */
  read: string;
  note?: string;
}

const github = 'https://github.com/boligolov/';

export const libraries: Library[] = [
  {
    id: 'python',
    name: 'Python',
    repo: github + 'txtab-python',
    needs: 'Python 3.10, nothing else',
    values: 'texts, `None` for null',
    install: `pip install git+${github}txtab-python`,
    read: `import txtab

doc = txtab.load("orders.txtab")
print(doc.verified, doc.diagnostics)    # True []

orders = doc.table("orders")
print(orders.columns["amount"]["unit"])  # USD
for record in orders.records:
    print(record)                        # ['1', '500.00']`,
  },
  {
    id: 'typescript',
    name: 'TypeScript and JavaScript',
    repo: github + 'txtab-typescript',
    needs: 'Node.js 22.18, or a browser',
    values: 'strings, `null` for null',
    install: `git clone ${github}txtab-typescript
cd txtab-typescript && npm install && npm run build
cd ../your-project && npm install ../txtab-typescript`,
    read: `import { load } from "txtab/node";

const doc = load("orders.txtab");
console.log(doc.verified, doc.diagnostics);        // true []

const orders = doc.table("orders")!;
console.log(orders.column("amount")!.get("unit")); // USD
console.log(orders.values("amount"));              // [ '500.00', null ]`,
    note: 'In a browser, <code>import { parse } from "txtab"</code> works on bytes. The <a href="/playground/">playground</a> runs on this library.',
  },
  {
    id: 'rust',
    name: 'Rust',
    repo: github + 'txtab-rust',
    needs: 'Rust 1.89',
    values: '`Option<&str>`, `None` for null',
    install: `cargo add txtab --git ${github}txtab-rust`,
    read: `fn main() -> Result<(), Box<dyn std::error::Error>> {
    let doc = txtab::load("orders.txtab")?;
    println!("{} {}", doc.verified(), doc.diagnostics.len());   // true 0

    let orders = doc.table("orders").unwrap();
    println!("{:?}", orders.column("amount").unwrap().attrs.get("unit"));   // Some("USD")
    for amount in orders.values("amount").unwrap() {
        println!("{amount:?}");   // Some("500.00")
    }
    Ok(())
}`,
  },
  {
    id: 'go',
    name: 'Go',
    repo: github + 'txtab-golang',
    needs: 'Go 1.24',
    values: '`Value{Text, Null}`',
    install: 'go get github.com/boligolov/txtab-golang',
    read: `package main

import (
	"fmt"
	"log"

	txtab "github.com/boligolov/txtab-golang"
)

func main() {
	doc, err := txtab.Load("orders.txtab")
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println(doc.Verified(), doc.Diagnostics) // true []

	orders := doc.Table("orders")
	fmt.Println(orders.Column("amount").Attrs.Get("unit")) // USD
	for _, record := range orders.Records {
		fmt.Println(record[1].Text, record[1].Null) // 500.00 false
	}
}`,
  },
  {
    id: 'r',
    name: 'R',
    repo: github + 'txtab-r',
    needs: 'R 4.2, and Rust 1.89 to build it',
    values: 'data frames with the types of the file, `NA` for null',
    install: `# install.packages("remotes")
remotes::install_github("boligolov/txtab-r")`,
    read: `library(txtab)

doc <- txtab_read("orders.txtab")
doc$verified                       # TRUE

orders <- txtab_data(doc, "orders")
attr(orders$amount, "txtab")$unit  # "USD"
sum(orders$amount, na.rm = TRUE)   # 500`,
    note: 'A binding to the Rust library. On Windows it also needs Rtools and <code>rustup target add x86_64-pc-windows-gnu</code>.',
  },
];

export const command = {
  repo: github + 'txtab-rust/blob/master/cli/README.md',
  install: `cargo install --git ${github}txtab-rust txtab-cli`,
  use: `txtab verify orders.txtab                             # is the file as it says
txtab describe orders.csv                             # writes orders.txtab about a CSV
txtab ddl postgres orders.txtab --data                # SQL that makes and fills the tables
txtab dump postgres://user@host/shop -o shop.txtab    # a database into a file
txtab restore shop.txtab postgres://user@host/copy    # and back`,
};
