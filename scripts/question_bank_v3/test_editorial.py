"""Regression checks for concrete defects found during the launch review.

The read-back tests recompute available mathematical/programming cases from
their displayed stems. They do not load answer-proof files or regenerate keys.
They cannot certify historical facts or the empirical difficulty of an item.
"""
import collections
import json
import random
import re
import unittest
from fractions import Fraction

import core
import history
import quality
import quantitative
import reading
import reasoning
from verify_answers import oracle


def selected(q):
    return [o['text'] for o in q['options'] if o['id'] in q['correctAnswers']]


def row_counts(q, pattern=r'^([1-3]) — '):
    return collections.Counter(re.match(pattern, o['text'])[1] for o in q['options'])


# Classification is intentionally a separate read-back grammar, not an import
# of the authoring family's model, values or answer-proofs.
CUES = {
    'mathematics': [
        ('rational_domain', '(x²−'), ('log_equation', 'log₂(x−'),
        ('sequence_sum', 'Арифметикалық прогрессияда'), ('tangent_intercept', 'жанама Oy'),
        ('radical_equation', '√(x+'), ('coordinate_distance', 'AB кесіндісінің ортасы'),
        ('probability_complement', 'құрылғының ақау'), ('rational_inequality', 'теңсіздігінің x∈'),
        ('parameter_root_count', 'екі әртүрлі оң түбірі'), ('log_system', 'log₂(x)+log₂(y)'),
        ('absolute_parameter', '|x−'), ('area_between_curves', 'графиктерімен шектелген'),
        ('optimization_rectangle', 'үш жағына'), ('binomial_probability', 'дәл екі табыстың'),
        ('spatial_section', 'Тікбұрышты параллелепипед'), ('trig_square_sum', 'sin t+cos t='),
        ('rational_system', '1/x²+1/y²'), ('inverse_function_domain', 'кері функциясы'),
    ],
    'informatics': [
        ('filtered_loop', 'if x%2==0:'), ('nested_loop', 'print(i+j)'),
        ('sql_group_total', 'SELECT SUM(amount)'), ('network_overhead', '25% артық жіберуді'),
        ('binary_search_steps', 'екілік іздеу'), ('string_slice_length', 'text['),
        ('image_depth', 'әр пиксельге 4 бит'), ('function_composition', 'g(f('),
        ('recursion_recurrence', 'F(0)=0'), ('graph_paths', 'Бағытталған ациклдік графта'),
        ('graph_shortest', 'Салмақты графта'), ('nested_triangle_sum', 's+=j'),
        ('stable_sort_inversions', 'кемімейтін ретке'), ('sql_join_cardinality', 'INNER JOIN'),
        ('compressed_transmission', 'бастапқы көлемінің 40%'), ('prefix_sum_update', 'A[1]-ге'),
        ('search_then_slice', 'B[::-1][0]'), ('file_record_budget', 'UTF-32'),
    ],
}


def read_back_parts(q):
    """Return a value per numbered mathematical/programming subproblem."""
    parts = re.split(r'\n([1-3])\) ', q['text'])
    values = {}
    for i in range(1, len(parts), 2):
        number, stem = parts[i:i + 2]
        family = next((f for f, cue in CUES[q['subject']] if cue in stem), None)
        if family == 'log_equation' and '≥' in stem:
            return None  # logarithmic inequality is outside this parser's scope
        if family is None:
            return None
        value = oracle({'subject': q['subject'], 'family': family, 'type': 'singleChoice', 'text': stem})
        if value is None:
            return None
        values[number] = Fraction(value)
    return values or None


class EditorialRegression(unittest.TestCase):
    def setUp(self):
        core.BANKS.clear()
        core.PROOFS.clear()

    def test_reading_scores_fit_the_announced_assessment(self):
        for k in range(75):
            for size in (2, 3, 5):
                text, data = reading.passage(k, size)
                self.assertIn('жиырма тапсырмадан', text)
                self.assertTrue(all(0 <= data[field] <= 20 for field in ('beforeA', 'beforeB', 'afterA', 'afterB')))
                self.assertNotIn('Бастапқы деңгейлер бірдей болмағандықтан', text)

    def test_rational_domain_prompt_does_not_disclose_selected_x(self):
        found = 0
        for k in range(180):
            p = quantitative.problem('mathematics', 'medium', k)
            if p['family'] != 'rational_domain':
                continue
            found += 1
            self.assertNotRegex(p['text'], r'ал [0-9]+≠')
            self.assertEqual(oracle({'text': p['text'], 'subject': 'mathematics', 'family': p['family'], 'type': 'singleChoice'}), p['value'])
        self.assertGreater(found, 10)

    def test_matching_numeric_distractors_are_false_and_balanced(self):
        for left, right in [(0, 0), (-4, 2), (Fraction(1, 20), Fraction(1, 2)), (1991, 1992)]:
            q = core.pair_item('mathematics', 'regression', 'medium', 'Екі нәтижені сәйкестендіріңіз.', left, right, 99, 98, 'Берілген нәтижелер.')
            self.assertEqual(row_counts(q), {'1': 3, '2': 3})
            expected = {'1': Fraction(left), '2': Fraction(right)}
            semantic_keys = []
            for o in q['options']:
                row, value = o['text'].split(' — ')
                if Fraction(value) == expected[row]:
                    semantic_keys.append(o['id'])
            self.assertEqual(set(semantic_keys), set(q['correctAnswers']))

    def test_numeric_multiple_has_no_fixed_true_row_or_option_count_cue(self):
        counts, single_true_rows, offsets = set(), set(), set()
        for k in range(48):
            q = quantitative.multi_numeric('mathematics', 'hard', k)
            self.assertEqual(row_counts(q, r'^([1-3])-тармақ: '), {'1': 2, '2': 2, '3': 2})
            counts.add(len(q['correctAnswers']))
            truths = selected(q)
            if len(truths) == 1:
                single_true_rows.add(truths[0][0])
            ps = [quantitative.problem('mathematics', 'hard', k * 7 + j * 11) for j in range(3)]
            semantic_keys = []
            for o in q['options']:
                row, value = o['text'].split('-тармақ: ')
                delta = Fraction(value) - ps[int(row) - 1]['value']
                if not delta:
                    semantic_keys.append(o['id'])
                else:
                    offsets.add(1 if delta > 0 else -1)
            self.assertEqual(set(semantic_keys), set(q['correctAnswers']))
        self.assertEqual(counts, {1, 2, 3})
        self.assertEqual(single_true_rows, {'1', '2', '3'})
        self.assertEqual(offsets, {-1, 1})

    def test_every_joint_hard_subcase_can_change_the_answer(self):
        rows = [(str(i), f'correct-{i}', [f'wrong-{i}-{j}' for j in range(3)]) for i in range(3)]
        correct, wrongs = reasoning.joint_answers(rows)
        truth_parts = correct.split('; ')
        changed = set()
        for wrong in wrongs:
            changed.update(i for i, (truth, alternative) in enumerate(zip(truth_parts, wrong.split('; '))) if truth != alternative)
        self.assertEqual(changed, {0, 1, 2})
        self.assertEqual(len(set(wrongs)), 3)

    def test_humanities_choices_have_equal_counts_per_row(self):
        single_true_rows = set()
        for subject in ('foreignLanguage', 'kazakhLanguage', 'russianLanguage', 'law', 'kazakhLiterature', 'russianLiterature'):
            for k in range(12):
                for level in ('medium', 'hard'):
                    q = reasoning.combined_case(subject, level, k, 'multipleChoice')
                    self.assertEqual(row_counts(q), {'1': 3, '2': 3} if level == 'medium' else {'1': 2, '2': 2, '3': 2})
                    if level == 'hard' and len(q['correctAnswers']) == 1:
                        single_true_rows.add(selected(q)[0][0])
                q = reasoning.combined_case(subject, 'hard', k, 'matching')
                self.assertEqual(row_counts(q), {'1': 3, '2': 3})
                self.assertEqual({v[0] for v in selected(q)}, {'1', '2'})
        self.assertEqual(single_true_rows, {'1', '2', '3'})

    def test_context_analysis_requires_two_or_three_conditions(self):
        reasoning.context_reasoning('law', 9)
        for q in core.BANKS['law']:
            truth = selected(q)[0].split('; ')
            self.assertEqual(len(truth), 2 if q['difficulty'] == 'medium' else 3)
            labels = [part.split(' — ')[0] for part in truth]
            changed = set()
            for o in q['options']:
                changed.update(label for label, a, b in zip(labels, truth, o['text'].split('; ')) if a != b)
            self.assertEqual(changed, set(labels))

    def test_history_includes_calendar_dates_without_tied_year_ordering(self):
        fs = history.kazakh_facts()
        self.assertTrue({1990, 1991, 1992}.issubset({f['year'] for f in fs}))
        for k in range(100):
            chosen = history.distinct_year_sample(fs, 6, random.Random(k))
            self.assertEqual(len({f['year'] for f in chosen}), 6)
        self.assertFalse(any('EXPO-2017' in f['event'] or '1916 жылғы' in f['event'] for f in fs))

    def test_history_hard_checks_interval_as_well_as_order(self):
        q = history.history_single('history', 'hard', 7)
        truth = selected(q)[0]
        order = truth.split('; ')[0]
        self.assertTrue(any(o['text'].split('; ')[0] == order and o['text'] != truth for o in q['options']))

    def test_history_multi_pairs_are_balanced_and_true_pair_varies(self):
        single_true_pairs = set()
        for k in range(36):
            q = history.history_multi('worldHistory', 'hard', k)
            pair_counts = collections.Counter()
            for o in q['options']:
                a, b = map(int, re.match(r'([1-6]) → ([1-6])', o['text']).groups())
                pair_counts[(min(a, b) - 1) // 2] += 1
            self.assertEqual(pair_counts, {0: 2, 1: 2, 2: 2})
            if len(q['correctAnswers']) == 1:
                a, b = map(int, re.match(r'([1-6]) → ([1-6])', selected(q)[0]).groups())
                single_true_pairs.add((min(a, b) - 1) // 2)
        self.assertEqual(single_true_pairs, {0, 1, 2})

    def test_history_context_distinguishes_chronology_from_causation(self):
        history.context_history('worldHistory', 4)
        q = core.BANKS['worldHistory'][-1]
        self.assertEqual(q['family'], 'timeline_evidence_limits')
        self.assertIn('тікелей себебі', selected(q)[0])

    def test_published_matching_and_multi_options_independently_recomputed(self):
        checked = collections.Counter()
        for subject in CUES:
            qs = json.loads((core.ROOT / f'miniapp/data/{subject}.json').read_text())
            for q in qs:
                if q['type'] not in ('matching', 'multipleChoice'):
                    continue
                values = read_back_parts(q)
                if values is None:
                    continue
                semantic_keys = []
                for o in q['options']:
                    match = re.match(r'^([1-3])(?: — |-тармақ: )(.+)$', o['text'])
                    self.assertIsNotNone(match, q['id'])
                    row, value = match.groups()
                    if Fraction(value) == values[row]:
                        semantic_keys.append(o['id'])
                self.assertEqual(set(semantic_keys), set(q['correctAnswers']), q['id'])
                checked[q['type']] += 1
        self.assertGreaterEqual(checked['matching'], 300)
        self.assertGreaterEqual(checked['multipleChoice'], 250)
        print('Independent composite read-back:', dict(checked))

    def test_published_probability_choices_are_distinct_and_within_range(self):
        data = core.ROOT / 'miniapp/data'
        subjects = json.loads((data / 'catalog.json').read_text())['subjects']
        checked = 0
        for subject in subjects:
            for q in json.loads((data / f'{subject}.json').read_text()):
                for prompt, options in quality.numeric_groups(q):
                    if not quality.asks_probability(prompt):
                        continue
                    values = [quality.fraction(option['text'][len(prefix):]) for prefix, option in options]
                    if not values or None in values:
                        continue
                    self.assertEqual(len(set(values)), len(values), q['id'])
                    self.assertTrue(all(0 <= value <= 1 for value in values), q['id'])
                    checked += 1
        self.assertGreaterEqual(checked, 300)


if __name__ == '__main__':
    unittest.main()
