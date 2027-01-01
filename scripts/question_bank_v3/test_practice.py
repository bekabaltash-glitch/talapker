"""Read back the supplementary practice items through the published test keys."""
import collections
import json
import math
import re
import unittest
from unicodedata import normalize

from core import ROOT


def payload(path):
    return json.loads((ROOT / path).read_text().split('=', 1)[1].strip().rstrip(';'))


def signature(q):
    return tuple(re.sub(r'[^\w]+', '', normalize('NFKC', q.get(field, '').casefold()))
                 for field in ('text', 'context', 'code'))


class PracticeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.spec = payload('miniapp/specification-2026.js')
        cls.keys = payload('telegram-api/worker/question-keys.js')
        cls.banks = {s: json.loads((ROOT / f'miniapp/data/{s}.json').read_text()) for s in cls.spec}

    def test_topic_membership_and_duplicates(self):
        for subject, bank in self.banks.items():
            by_id = {q['id']: q for q in bank}
            archived = json.loads((ROOT / f'miniapp/legacy-training/{subject}.json').read_text())
            signatures = {signature(q) for q in bank + archived if '_v3_320' not in q['id']}
            rows = (ROOT / 'scripts/question_bank_v3/spec_2026/practice.txt').read_text().splitlines()
            for line in rows:
                if not line.startswith(subject + '|'):
                    continue
                _, row, number, level, prompt, key, *rest = line.split('|')
                qid = f'{subject}_v3_{32000 + int(number):05}'
                q = by_id[qid]
                unit = self.spec[subject]['topics'][int(row) - 1]
                self.assertEqual(unit['practiceIds'].count(qid), 1)
                self.assertEqual((q['topic'], q['difficulty']), (unit['id'], level))
                self.assertNotIn(signature(q), signatures, qid)
                signatures.add(signature(q))
                self.assertEqual((q['text'], q.get('context', '')), prompt.partition(' ~ ')[::2])
                self.assertEqual(q['explanation'], rest[-1])
                self.assertEqual([o['text'] for o in q['options'] if o['id'] in q['correctAnswers']], [key])
                self.assertEqual(self.keys[qid][:4], [subject, 'singleChoice', 1, q['correctAnswers'][0]])

    def test_calculations(self):
        # Check the displayed values after shuffling, separately from authoring proofs.
        cases = {
            'mathLiteracy': {1: .6 * 1.2 * 100, 4: 5/10, 7: 15 * (35 - 15), 10: (8 - 2)**2},
            'physics': {16: 2 * 3.14 * .4 / (8/4), 20: 2.8e-8 * 2500 / 17.5 * 1e6,
                        21: 100 / 2**(144/72), 23: (1 - .7 * 1.2) * 100},
            'biology': {24: .34 * 10 * 2},
            'chemistry': {22: 380.8 / (100 * .8 / 160), 23: 200 * .9 / 60 * 100},
            'geography': {15: round(3900/90, 1), 22: round(1364.1 * .46, 1)},
            'informatics': {2: 100 * 30 * 80 * 8 / 240000, 19: 25 * 8 / 5},
        }
        for subject, tasks in cases.items():
            for number, expected in tasks.items():
                qid = f'{subject}_v3_{32000 + number:05}'
                q = next(q for q in self.banks[subject] if q['id'] == qid)
                answer = next(o['text'] for o in q['options'] if o['id'] == self.keys[qid][3])
                actual = float(re.match(r'[0-9,]+', answer)[0].replace(',', '.'))
                self.assertTrue(math.isclose(expected, actual), qid)

    def test_second_collection(self):
        for subject, bank in self.banks.items():
            singles = [q for q in bank if q['id'].startswith(subject + '_v3_330')]
            if subject == 'reading':
                singles = [q for q in bank if q.get('contextId') in {
                    f'reading_case_{i}' for i in range(3, 9)}]
                groups = collections.Counter(q['contextId'] for q in singles)
                self.assertEqual(sorted(groups.values()), [2, 2, 3, 3, 5, 5])
            self.assertEqual(len(singles), 20, subject)
            stems = collections.Counter(signature(q) for q in bank)
            for q in singles:
                qid = q['id']
                self.assertEqual(stems[signature(q)], 1, qid)
                topic = self.spec[subject]['topics'][q['specification']['row'] - 1]
                self.assertEqual(topic['practiceIds'].count(qid), 1, qid)
                self.assertEqual(q['topic'], topic['id'])
                self.assertEqual(self.keys[qid][3], q['correctAnswers'][0])
                self.assertNotRegex(q['text'] + q['explanation'], r'https?://|testcenter|Qazstep')

    def test_second_collection_calculations(self):
        values = {
            'mathematics': {4: 7**3 - 3*10*7, 5: 5*1, 9: 8-3, 11: sum(range(-1,5)), 13: 13*20, 16: (9+12-15)/2, 18: 100*12/3},
            'informatics': {3: 640*480*4/8192, 4: 120*6/8, 5: 0x2f+0b101, 9: sum(range(2,12,3)), 11: sum([2,4,6])+sum([2,9,6]), 12: 13+6+3+1+1, 20: 200+2*(12+2)},
            'chemistry': {9: 100*(13-2.24/22.4*65)/13, 10: 4.6/23/2*22.4, 17: 54/180, 18: 56000/28, 19: 100*11.2/(25/100*56)},
            'geography': {2: 12*.5**2*100, 6: 27/.6*100, 7: 12/20*100, 9: (1240-160)/540, 14: 8400-5100+900-1600, 15: 9600/800, 16: 500*.4*.8},
            'biology': {2: 60000*.1**3, 14: 12*2, 17: 2*.3*.7*100},
            'physics': {1: 20**2/20, 2: 60*8, 3: 100*360/450, 7: 120*450/300, 8: 780*.35/.65, 12: 10*1.4/2, 13: .4*.25*5*.5, 14: 200*.005/.04, 16: 60*3/2, 17: 340*1.2/2, 20: 5-2.2},
            'mathLiteracy': {1: 99+(252-189)/3, 2: sum(str(i).count('2') for i in range(1,121)), 3: (18*1800-24600)/600, 4: (1-2*(1/6+1/9))*9, 6: 15-15*.2/.75, 7: 32-5*3, 11: 900//5+1, 12: 2/(1/60+1/90), 13: sum(range(12,34,3)), 14: (76-1)/3, 15: 240-140, 16: 2*(10+24), 17: 15*11-12*8, 19: 30*20+2*10*(30+20), 20: 12*(12/3-2)},
        }
        for subject, tasks in values.items():
            for i, expected in tasks.items():
                qid = f'{subject}_v3_{33000+i}'
                q = next(q for q in self.banks[subject] if q['id'] == qid)
                answer = next(o['text'] for o in q['options'] if o['id'] == self.keys[qid][3])
                self.assertAlmostEqual(float(re.match(r'[0-9,]+', answer)[0].replace(',', '.')), expected, msg=qid)
