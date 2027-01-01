"""Release filter for the public practice bank. Never renumber published IDs."""
from collections import Counter, defaultdict
import json
import random
import re

from core import ROOT, fmt
from quality import fraction, asks_probability

REPORT = {}
JOINT = re.compile(r'; (?=\d — )')
NUMBERED = re.compile(r'^\d+\) (.*)$', re.M)
NOISE = re.compile('қаріп өлшемі|кеңсенің қабырғасы|құжатқа түскен жарық|ақпараттың түсі|кітап мұқабасын|абзац санын|орындық өндірісі', re.I)


def dependencies():
    # Existing Arena practice decks refer to actual IDs, including parts of blocks.
    deck = json.loads((ROOT / 'miniapp/quiz-data/arena-practice.json').read_text())
    return {qid for units in deck['subjects'].values() for _, ids in units for qid in ids}


def replace_wrong(q, alternatives):
    key, = q['correctAnswers']
    random.Random(q['id'] + '/choices').shuffle(alternatives)
    for option in q['options']:
        if option['id'] != key:
            option['text'] = alternatives.pop()


def improve_options(q):
    """Decouple the answer from majority voting and from off-by-one guesses."""
    family = q['family']
    if len(q['options']) != 4:
        return
    answer = next(o['text'] for o in q['options'] if o['id'] in q['correctAnswers'])
    if family.startswith('integrated_') or family == 'shared_text_analysis':
        parts = JOINT.split(answer)
        if len(parts) not in (2, 3):
            return
        rows = [JOINT.split(o['text']) for o in q['options']]
        # Each individual response occurs twice, so frequency gives no hint.
        alt = [next(r[i] for r in rows if r[i] != v) for i, v in enumerate(parts)]
        masks = (1, 2, 3) if len(parts) == 2 else (3, 5, 6)
        replace_wrong(q, ['; '.join(alt[i] if mask & (1 << i) else p
                                   for i, p in enumerate(parts)) for mask in masks])
    elif family == 'chronology_and_interval':
        order, gap = answer.split('; ')
        other = next(o['text'].split('; ')[0] for o in q['options'] if not o['text'].startswith(order))
        years = int(gap.split()[1])
        offset = random.Random(q['id']).choice((-1, 1)) if years > 1 else 1
        other_gap = f'аралығы {years+offset} жыл'
        replace_wrong(q, [order+'; '+other_gap, other+'; '+gap, other+'; '+other_gap])
    else:
        value = fraction(answer)
        if value is None or value <= 0:
            return
        # Misapplied percentages, missing factors, series/parallel confusion, etc.
        factors = {
            'successive_discounts': (70, 80, 90, 72),
            'tax_after_discount': (970, 850, 1120, 952),
            'two_stage_work': (1, 2, 6, 3),
            'dna_hydrogen': (20, 24, 30, 26),
            'natural_growth': (8, 20, 28, 12),
            'braking_distance': (1, 4, 8, 2),
            'map_distance': (1, 100, 1000, 10),
            'parallel_current': (1, 2, 4, 3),
        }
        if family not in factors:
            return
        a, b, c, d = factors[family]
        replace_wrong(q, [fmt(value * n / d) for n in (a, b, c)])


def curate(subject, questions, linked):
    stats = Counter()
    units = defaultdict(list)
    for q in questions:
        units[q.get('contextId', q['id'])].append(q)
    counts, seen = Counter(), set()
    retained = set()

    def priority(block):
        # Retain all topic anchors, linked exercises and authored passages first.
        return (not any(q['id'] in linked or q['family'].startswith('authored_') for q in block),
                any(q.get('mixedTopics') for q in block),
                max(len(o['text']) for q in block for o in q['options']))

    for block in sorted(units.values(), key=priority):
        q = block[0]
        family = q['family']
        group = (family, q['difficulty'])
        number = q.get('contextSize', 1)
        if len(block) != number:
            raise ValueError('Broken source block: ' + q['id'])
        cap = None
        signature = None
        if family == 'chronology_and_interval':
            cap = 250 if subject == 'history' else 100
            signature = (family, *sorted(NUMBERED.findall(q['text'])))
        elif family == 'chronology_comparison':
            cap = 150 if subject == 'history' else 75
        elif family.startswith(('integrated_', 'matching_', 'analysis_')):
            signature = (q['type'], *sorted(NUMBERED.findall(q['text']))) if NUMBERED.search(q['text']) else None
            if family.startswith('integrated_'):
                group = ('joint', q['difficulty'])
                cap = {'easy': 35, 'medium': 110, 'hard': 155}[q['difficulty']]
        elif number > 1:
            cap = {2: 41, 3: 55, 5: 60}[number] if subject == 'reading' else 18
        elif subject == 'mathLiteracy' and not asks_probability(q['text']):
            cap = 54
        elif subject in ('informatics','mathematics','physics','chemistry','biology','geography') and q['type']=='singleChoice' and not asks_probability(q['text']):
            cap = 32
        reason = None
        if priority(block)[0]:
            if any(NOISE.search(o['text']) for part in block for o in part['options']):
                reason = 'irrelevant_options'
            elif signature and signature in seen:
                reason = 'same_cases_reordered'
            elif cap is not None and counts[group] >= cap:
                reason = 'repeated_template'
        if reason:
            stats[reason] += number
            continue
        if signature:
            seen.add(signature)
        counts[group] += 1
        retained.update(part['id'] for part in block)

    kept = [q for q in questions if q['id'] in retained]
    # Keep complete reading passages and protected questions when trimming easy drills.
    surplus = sum(q['difficulty']=='easy' for q in kept) - sum(q['difficulty']!='easy' for q in kept)//9
    if surplus > 0:
        removable = [q for q in kept if q['difficulty']=='easy' and not q.get('contextId')
                     and q['id'] not in linked and not q['family'].startswith('authored_')]
        removable.sort(key=lambda q: counts[(q['family'],'easy')], reverse=True)
        drop = {q['id'] for q in removable[:surplus]}
        kept = [q for q in kept if q['id'] not in drop]
        stats['easy_quota'] = len(drop)
    for q in kept:
        before = [o['text'] for o in q['options']]
        improve_options(q)
        stats['improved_choices'] += before != [o['text'] for o in q['options']]
    assert sum(q['difficulty']=='easy' for q in kept)*10 <= len(kept), subject
    REPORT[subject] = dict(before_filter=len(questions), retained=len(kept), **stats)
    return kept
