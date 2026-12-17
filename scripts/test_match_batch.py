import json
import tempfile
import unittest
from pathlib import Path
import match_batch as b


class MatchTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / 'results.json'
        rows = [{'id': i, 'request': {'skill': 'Действие 🔍'}, 'key': b.fingerprint([b.VERSION, i, {'skill': 'Действие 🔍'}])} for i in range(3)]
        self.batch = dict(items=rows, version=b.VERSION, mode='pilot',
                          batchId=b.fingerprint(['pilot', b.VERSION, [r['key'] for r in rows]]))
        self.good = dict(action='same', object='same', test='full', reason='verified')

    def test_resume(self):
        replies = iter([self.good, KeyboardInterrupt()])

        def infer(_):
            result = next(replies)
            if isinstance(result, KeyboardInterrupt):
                raise result
            return result
        with self.assertRaises(KeyboardInterrupt):
            b.process(self.batch, self.path, infer)
        self.assertEqual(len(json.loads(self.path.read_text())['results']), 1)
        self.assertTrue(b.process(self.batch, self.path, lambda _: self.good))
        self.assertTrue(b.process(self.batch, self.path, lambda _: self.fail('Already done')))

    def test_retries(self):
        replies = iter([{}, {}, self.good, self.good])
        self.assertFalse(b.process(self.batch, self.path, lambda _: next(replies)))
        self.assertEqual(json.loads(self.path.read_text())['results'][0]['attempts'], 2)
        self.assertTrue(b.process(self.batch, self.path, lambda _: self.good))

    def test_tamper(self):
        self.batch['items'][0]['request'] = {}
        with self.assertRaises(ValueError):
            b.process(self.batch, self.path, lambda _: self.good)

    def test_smaller_batch_preserves_larger_cache(self):
        b.process(self.batch, self.path, lambda _: self.good)
        one = self.batch['items'][:1]
        subset = dict(self.batch, items=one, batchId=b.fingerprint(['pilot', b.VERSION, [one[0]['key']]]))
        for batch in (subset, self.batch):
            self.assertTrue(b.process(batch, self.path, lambda _: self.fail('Lost cached result')))


if __name__ == '__main__':
    unittest.main()
