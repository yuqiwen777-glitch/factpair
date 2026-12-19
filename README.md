# FactPair · 双语数字核查与合成数据实验

**[交互回放 / Interactive trace](https://yuqiwen777-glitch.github.io/factpair/lab.html)** · [核查工具](https://yuqiwen777-glitch.github.io/factpair/) · [Python pipeline](synthesis.py) · [Examples](examples.json)

A reproducible bilingual ledger-repair task generator, stateful tool simulator and numeric QA baseline. Built with AI coding assistance. No live model or training run.

## 什么情况下逐行核查反而更差？

上海和广州的金额互换后，全文数字及其出现次数不变。如果译者只改变了段落顺序，按行检查又可能误报。用同一批 200 条留出样本比较三种方法。每份稿件判一次，含错为正类。

| Method | TP | FP | TN | FN | F1 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full-document multiset | 75 | 0 | 100 | 25 | 0.857 |
| Line alignment | 100 | 50 | 50 | 0 | 0.800 |
| Known city IDs | 100 | 0 | 100 | 0 | 1.000 |

全文核查漏掉全部 25 个互换案例。逐行核查识别了这些错误，同时误报了 50 份顺序变化的正确稿件。第三组直接使用已知实体映射，作为结构化数据的参考上限。真实译文中的实体识别、歧义和长文本没有在此测量。三组均复用 [网页匹配器](core.js)，统计的是检错能力，不是模型修复成功率。

## Reproduce

Python 3.10+ and Node 20+. No dependencies. Reference run used Python 3.14 and Node 24.

```sh
python -m unittest test_synthesis
node test.js
python synthesis.py
node compare.js
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/lab.html. The static replay uses five checked-in examples. Generated files stay under generated/. See [comparison code](compare.js), [verifier tests](test_synthesis.py) and [matching tests](test.js).

## Dataset card

- 500 synthetic source ledgers, seed 42. Each produces one clean and one modified draft. Four balanced edits cover swapping two values, multiplying one by ten, adding one source unit or dropping one city. Half of the groups request a row shuffle. A shuffle can preserve the original order.
- Split by ledger before evaluation. 400 groups of 3–5 cities for train, 100 of 6–9 cities for test. Both variants stay together. Cities and corruption families overlap. The train split is reserved, no model has been fitted.
- 1,000 reference trajectories, 6,371 tool calls including submissions, 625 writes. A deterministic controller reads evidence, converts integer 万元 to CNY, repairs the draft and submits. The replay validator reconstructs observations and final state. All references pass by construction. Mutation tests cover forged responses, skipped repairs, absent evidence, extra actions and budget violations.
- Each generated JSONL row contains group, split, label, source, draft and trace. For agent evaluation expose only sorted city IDs and draft. Keep label, group, source and trace private to the environment. Instantiate Desk(task) and pass actions to call. Never give the task object to a policy. Submit a list of action/result pairs to verify(task, trace). Reference actions are not the only accepted order.
- Budget is 2n+1 calls. A city may be written once after lookup. A no-op write is invalid. Every city requires evidence before submission. This simplified environment excludes retries on failed writes, live APIs and free-text extraction.

## Editorial tool

Import aligned UTF-8 files, resolve each flag with a note and export CSV or JSON. Run node cli.js source.txt translation.txt for line-level JSON. Exit 1 indicates flagged segments. Numeric keys use decimal shifts, currency, percentage points, metric units and year-first dates. Assumes USD for $, CNY for ¥ and 元. Same-line swaps, ambiguous abbreviations and spelled-out numbers need human review. No conversion of exchange rates. No remote text processing.
