const { audit } = require("./core");
const fs = require("node:fs");
const [a, b] = process.argv.slice(2);
if (!a || !b) throw Error("node cli.js source.txt translation.txt");
const rows = audit(fs.readFileSync(a, "utf8"), fs.readFileSync(b, "utf8"));
console.log(JSON.stringify(rows, null, 2));
if (rows.some((x) => x.flag)) process.exitCode = 1;
