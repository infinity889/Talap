import json
import tempfile
import unittest
from pathlib import Path
import talap_batch as batch


class BatchTest(unittest.TestCase):
    def test_recovery_uses_distinct_recipe_and_preserves_timing(self):
        class Backend:
            recovery = False

            def __call__(self, text):
                if not self.recovery:
                    raise ValueError("Too long")
                return [{"a": "Calibrate", "o": "sensor"}]

        with tempfile.TemporaryDirectory() as tmp:
            rows = [{"id": "a", "text": "Calibrate sensor."}]
            path = Path(tmp) / 'results.json'
            self.assertTrue(batch.process(rows, path, Backend()))
            item = json.loads(path.read_text())["results"][0]
            self.assertEqual(item["recipe"], "recovery")
            self.assertNotEqual(item["key"], batch.sha(batch.VERSION + ":" + batch.sha(rows[0]["text"])))

    def test_resume_and_isolation(self):
        rows = [{"id": str(i), "text": "Read maps."} for i in range(4)]
        calls = []

        def fake(text):
            calls.append(text)
            if len(calls) in (2, 3):
                raise ValueError('bad output')
            return [{"a": "Read", "o": "maps"}]

        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "results.json"
            self.assertFalse(batch.process(rows, path, fake))
            self.assertEqual(len(json.loads(path.read_text())['results']), 4)
            self.assertTrue(batch.process(rows, path, fake))
            self.assertEqual(len(calls), 6)
            self.assertTrue(batch.process(rows, path, fake))
            self.assertEqual(len(calls), 6)
            rows[2]["text"] = "🔧 Read maps."
            batch.process(rows, path, fake)
            self.assertEqual(len(calls), 7)

    def test_long(self):
        text = "Тест! " * 1800
        self.assertEqual("".join(batch.chunks(text)), text)

    def test_interruption_after_checkpoint(self):
        rows = [{"id": "a", "text": "Read."}, {"id": "b", "text": "Write."}]
        calls = []

        def interrupt(text):
            if text == "Write.":
                raise KeyboardInterrupt()
            return []

        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "results.json"
            with self.assertRaises(KeyboardInterrupt):
                batch.process(rows, path, interrupt)
            self.assertEqual(len(json.loads(path.read_text())["results"]), 1)
            self.assertTrue(batch.process(rows, path, lambda text: calls.append(text) or []))
            self.assertEqual(calls, ["Write."])

    def test_kazakh_and_unicode(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "results.json"
            rows = [{"id": "k", "text": "Құралды тексеру"}]
            self.assertTrue(batch.process(rows, path, lambda _: self.fail("Manual review expected")))
            self.assertEqual(json.loads(path.read_text())["results"][0]["status"], "review")
        text = "🔍 Check sensor."
        result = batch.extract(text, lambda _: [{"a": "Check", "o": "sensor"}])
        self.assertEqual(result[0]["end"], len(text) + 1)


if __name__ == "__main__":
    unittest.main()
