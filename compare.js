// Exercise the same matcher as the public review UI.
const fs = require("node:fs");
const path = require("node:path");
const { audit } = require("./core");
const root = process.argv[2] || "generated";
const test = fs
  .readFileSync(path.join(root, "tasks.jsonl"), "utf8")
  .trim()
  .split(/\r?\n/)
  .map(JSON.parse)
  .filter((x) => x.split === "test");
const metrics = {};
for (const mode of ["global", "line", "city"]) {
  const counts = { tp: 0, fp: 0, tn: 0, fn: 0, missed: {} };
  for (const { source, draft, label } of test) {
    const cities = Object.keys(source);
    const left = cities.map((c) => c + " " + source[c] + "万元").join("\n");
    const order = mode === "city" ? cities : Object.keys(draft);
    const right = order
      .map((c) => (draft[c] === undefined ? "" : c + " CNY " + draft[c]))
      .join("\n");
    const flag = audit(left, right, mode === "global").some((r) => r.flag);
    const error = label !== "clean";
    counts[(flag === error ? "t" : "f") + (flag ? "p" : "n")]++;
    if (error && !flag) counts.missed[label] = (counts.missed[label] || 0) + 1;
  }
  const { tp, fp, fn } = counts;
  metrics[mode] = { ...counts, f1: (2 * tp) / (2 * tp + fp + fn) };
}
console.log(JSON.stringify(metrics, null, 2));
