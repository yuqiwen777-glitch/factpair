# FactPair

Local Chinese–English numeric consistency checker for editors · 万 / 亿, million, percentages and duplicates

**[Try the live demo](https://yuqiwen777-glitch.github.io/factpair/)** · 译文里，哪个数字变了？

粘贴中英文段落，查找漏译、增译或数值变化。文本只在本地处理。 按数值与出现次数匹配，无法识别主语互换、币种变化或中文大写数字。请对照上下文复核。

Paste a bilingual draft to flag numbers that disappeared or appeared in translation. For example, 1.2 万 matches 12,000 while 58% and 85% are flagged separately. Export the review list as JSON.

NFKC normalization → signed decimal tokenization → string decimal shifts → multiset reconciliation. Each target occurrence is consumed once. Expected linear matching time with a Map. Percentages have their own keys.

This checks numeric consistency only. Swapping two subjects can pass. No currency conversion, spelled-out numerals, scientific notation or date parsing. Hyphens can be read as signs. Use short aligned passages.

## Run locally

Open index.html in a browser. No build, network requests or API keys required. Run `node test.js` with Node 20+ to execute the regression checks.

- [Core logic](core.js)
- [Browser UI](app.js)
- [Tests](test.js)

Built with AI coding assistance. All examples are synthetic.

