import unittest
from copy import deepcopy
from synthesis import build, reference, verify


class TestPipeline(unittest.TestCase):
    def test_groups(self):
        tasks = build()
        self.assertEqual(tasks, build())
        self.assertEqual(len(tasks), 1000)
        self.assertEqual(len({tuple(sorted(t["source"].items())) for t in tasks}), 500)
        for group in range(500):
            pair = [t for t in tasks if t["group"] == group]
            self.assertEqual(len(pair), 2)
            self.assertEqual(pair[0]["split"], pair[1]["split"])
            self.assertEqual(pair[0]["source"], pair[1]["source"])
            self.assertNotEqual(pair[0]["draft"], pair[1]["draft"])

    def test_replay(self):
        for task in build():
            trace = reference(task)
            self.assertEqual(verify(task, trace), "ok")
            self.assertNotEqual(verify(task, trace[:-1]), "ok")
            forged = deepcopy(trace)
            forged[0]["result"] = "forged"
            self.assertEqual(verify(task, forged), "observation")
            if task["label"] != "clean":
                skipped = [s for s in trace if s["action"]["tool"] != "put"]
                self.assertEqual(verify(task, skipped), "wrong ledger")

    def test_illegal(self):
        task = build()[0]
        city = next(iter(task["source"]))
        self.assertEqual(verify(task, [{"action": {"tool": "submit"}, "result": "submitted"}]), "missing evidence")
        self.assertEqual(verify(task, [{"action": {"tool": "put", "city": city, "cny": 1}, "result": "updated"}]), "invalid write")
        self.assertEqual(verify(task, [None]*100), "budget")
        self.assertNotEqual(verify(task, reference(task)*2), "ok")

