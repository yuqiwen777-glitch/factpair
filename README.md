# FactPair · 双语数字复核

[Review a translation](https://yuqiwen777-glitch.github.io/factpair/) · [Core](core.js) · [CLI](cli.js)

A local editorial queue for bilingual reports. Import two UTF-8 files with one aligned segment per line. Resolve each flag with a note and export all rows as CSV or JSON before editing or closing. No network processing.

**Regression case** — Shanghai 320 / Guangzhou 230 translated as Shanghai 230 / Guangzhou 320. Whole-document counts match. Segment mode catches both. Empty lines preserve alignment.

Numbers are normalized with string decimal shifts, then reconciled as multisets per line. Currency codes, percent vs percentage points, supported metric units and year-first numeric dates have distinct keys. USD is assumed for $, CNY for ¥ and 元. No exchange rates or calendar validation. Ambiguous abbreviations, OCR, standalone signs, ranges and within-line subject swaps need human review. Matching numbers do not establish factual accuracy.

Run node test.js or node cli.js source.txt translation.txt > audit.json. Exit 1 indicates at least one flagged segment. CLI uses line alignment. No npm dependencies.
