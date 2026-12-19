"""Paired bilingual ledger repair tasks. Standard library only, Python 3.10+."""
import argparse
import json
import random
from collections import Counter
from pathlib import Path

CITIES = dict(Shanghai="上海", Beijing="北京", Nanjing="南京", Hangzhou="杭州",
              Chengdu="成都", Suzhou="苏州", Wuhan="武汉", Shenzhen="深圳",
              Xiamen="厦门", Qingdao="青岛", Ningbo="宁波", Guangzhou="广州")
KINDS = ("swap", "scale", "digit", "missing")


def build(seed=42, groups=500):
    rng = random.Random(seed)
    rows = []
    for i in range(groups):
        split = "test" if i % 5 == 0 else "train"
        n = rng.randint(6, 9) if split == "test" else rng.randint(3, 5)
        cities = rng.sample(list(CITIES), n)
        # Source uses integer ten-thousands of CNY. No floating point needed.
        source = dict(zip(cities, rng.sample(range(11, 9999), n)))
        clean = {k: v * 10000 for k, v in source.items()}
        a, b = rng.sample(cities, 2)
        kind = KINDS[i % len(KINDS)]
        bad = clean.copy()
        if kind == "swap":
            bad[a], bad[b] = bad[b], bad[a]
        elif kind == "scale":
            bad[a] *= 10
        elif kind == "digit":
            bad[a] += 10000
        else:
            del bad[a]
        order = rng.sample(cities, n) if (i // 4) % 2 else cities
        for label, draft in [("clean", clean), (kind, bad)]:
            task = {"group": i, "split": split, "label": label, "source": source,
                    "draft": {c: draft[c] for c in order if c in draft}}
            rows.append(task)
    rng.shuffle(rows)
    return rows


class Desk:
    """The controller gets the city list and draft, then calls the three tools."""

    def __init__(self, task):
        self.source = task["source"]
        self.draft = task["draft"].copy()
        self.seen = set()
        self.changed = set()
        self.done = False

    def call(self, action):
        if self.done or not isinstance(action, dict):
            raise ValueError("invalid or post-submit action")
        if action == {"tool": "submit"}:
            if self.seen != set(self.source):
                raise ValueError("missing evidence")
            self.done = True
            return "submitted"
        city = action.get("city")
        if not isinstance(city, str) or city not in self.source:
            raise ValueError("unknown city")
        if action == {"tool": "lookup", "city": city}:
            self.seen.add(city)
            return f"{CITIES[city]}：{self.source[city]}万元"
        value = action.get("cny")
        if (action != {"tool": "put", "city": city, "cny": value}
                or type(value) is not int or city not in self.seen
                or city in self.changed or value == self.draft.get(city)):
            raise ValueError("invalid write")
        self.changed.add(city)
        self.draft[city] = value
        return "updated"


def reference(task):
    desk = Desk(task)
    trace = []

    def invoke(**action):
        result = desk.call(action)
        trace.append({"action": action, "result": result})
        return result

    for city in sorted(task["source"]):
        evidence = invoke(tool="lookup", city=city)
        amount = int(evidence.split("：")[1].removesuffix("万元")) * 10000
        if task["draft"].get(city) != amount:
            invoke(tool="put", city=city, cny=amount)
    invoke(tool="submit")
    return trace


def verify(task, trace):
    desk = Desk(task)
    if not isinstance(trace, list) or len(trace) > 2 * len(desk.source) + 1:
        return "budget"
    try:
        for step in trace:
            if not isinstance(step, dict) or set(step) != {"action", "result"}:
                return "schema"
            if desk.call(step["action"]) != step["result"]:
                return "observation"
    except ValueError as exc:
        return str(exc)
    if not desk.done:
        return "no submission"
    if desk.draft != {k: v * 10000 for k, v in desk.source.items()}:
        return "wrong ledger"
    return "ok"


def run(out):
    out.mkdir(parents=True, exist_ok=True)
    counts = Counter()
    examples = {}
    tasks = build()
    with (out / "tasks.jsonl").open("w", encoding="utf8") as f:
        for t in tasks:
            trace = reference(t)
            verdict = verify(t, trace)
            if verdict != "ok":
                raise RuntimeError(verdict)
            counts[t["split"]] += 1
            counts["steps"] += len(trace)
            counts["edits"] += sum(s["action"]["tool"] == "put" for s in trace)
            record = {**t, "trace": trace}
            if t["split"] == "test":
                examples.setdefault(t["label"], record)
            f.write(json.dumps(record, ensure_ascii=False) + "\n")
    for name, obj in [("examples", examples), ("counts", counts)]:
        (out / (name + ".json")).write_text(
            json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(dict(counts))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path("generated"))
    run(parser.parse_args().out)
