"""Provision the private, separate scored exam bank for the Worker."""
import collections
import json
import random
import secrets

from core import BANKS, ROOT, item
from generate import (
    NUMERIC, TEXTUAL, combined_case, context_history, context_info,
    context_numeric, context_reasoning, emit_problem, history_matching,
    history_multi, history_single, match_numeric, multi_numeric,
)
from history import facts
from quality import fix_numeric_choices
from reading import generate_reading
from reasoning import CASES

SUBJECTS = NUMERIC + TEXTUAL + ['worldHistory', 'history', 'reading', 'mathLiteracy']
LEVELS = ('easy', 'medium', 'hard')
TARGET = ROOT / 'telegram-api/worker/private-assessment-bank.js'
FIELDS = ('id', 'type', 'difficulty', 'text', 'topic', 'family', 'points', 'options', 'correctAnswers',
          'context', 'contextId', 'contextSize', 'contextPosition', 'code', 'mixedTopics')


def stem(q):
    return tuple(' '.join((q.get(key) or '').casefold().split()) for key in ('text', 'context', 'code'))


def reverse_questions(subject, rng):
    # Changing the direction of recall produces a different question from the publicly graded drill.
    if subject in ('history', 'worldHistory'):
        source = facts(subject)
        for year in sorted({f['year'] for f in source}):
            correct = rng.choice([f for f in source if f['year'] == year])
            others = rng.sample([f for f in source if f['year'] != year], 3)
            item(subject, 'date_to_event', 'easy', f'{year} жылы қай оқиға болды?',
                 correct['event'], [f['event'] for f in others], correct['meaning'], correct['topic'])
        return
    source = CASES[subject]
    for answer in sorted({row[1] for row in source}):
        row = rng.choice([row for row in source if row[1] == answer])
        others = rng.sample([v for v in source if v[1] != answer and answer not in v[2]], 3)
        prompt = (f'Выберите задание, для которого верный ответ — «{answer}».'
                  if subject == 'russianLanguage' else f'Дұрыс жауабы «{answer}» болатын тапсырманы таңдаңыз.')
        item(subject, 'recognize_' + row[4], 'easy', prompt, row[0], [v[0] for v in others], row[3], row[4])


def generate(subject, base, rng, batch):
    if subject == 'reading':
        generate_reading(40, base)
        return
    numeric = subject in NUMERIC or subject == 'mathLiteracy'
    language = subject in TEXTUAL
    if subject == 'biology' and batch == 0:
        biology_foundations(rng)
    if not numeric and batch == 0:
        reverse_questions(subject, rng)
    for offset in range(130):
        k = base + offset
        for level in LEVELS:
            if numeric:
                emit_problem(subject, level, k)
            elif language:
                combined_case(subject, level, k)
            else:
                history_single(subject, level, k)
        if subject in ('history', 'mathLiteracy'):
            continue
        if offset < 44:
            if language:
                context_reasoning(subject, k)
            elif subject == 'worldHistory':
                context_history(subject, k)
            elif subject == 'informatics':
                context_info(k)
            else:
                context_numeric(subject, k)
        for level in LEVELS[1:]:
            if numeric:
                multi_numeric(subject, level, k)
                match_numeric(subject, level, k)
            elif language:
                combined_case(subject, level, k, 'multipleChoice')
                combined_case(subject, level, k, 'matching')
            else:
                history_multi(subject, level, k)
                history_matching(subject, level, k)


def biology_foundations(rng):
    authored = ROOT / '.appdata/private-assessments/biology.json'
    if authored.exists():
        for topic, text, answer, alternatives in json.loads(authored.read_text()):
            item('biology', 'verified_' + topic, 'easy', text, answer, alternatives, answer, topic)
        return
    for bases in rng.sample(range(11, 71), 18):
        item('biology', 'dna_base_pairs', 'easy',
             f'ДНҚ фрагментінде {bases} A–T жұбы және {bases + 5} G–C жұбы бар. Фрагментте қанша тимин бар?',
             bases, [bases + 5, 2 * bases, 2 * bases + 5], 'Әрбір A–T жұбында бір тимин бар.', 'genetics')
    for count in rng.sample(range(121, 221), 18):
        breeders = count - 37
        item('biology', 'population_age_groups', 'easy',
             f'Популяцияда {count} дара бар. Олардың 19-ы жас дара, 18-і көбею кезеңінен өткен. Көбею жасындағы дара саны қанша?',
             breeders, [count - 19, count - 18, count + 37],
             'Жас және көбею кезеңінен өткен дараларды жалпы саннан азайтыңыз.', 'ecology')


def select(subject, public_stems, rng):
    unique = set(public_stems)
    groups = collections.defaultdict(list)
    singles = collections.defaultdict(list)
    for q in BANKS[subject]:
        if q.get('contextId'):
            groups[q['contextId']].append(q)
    for q in BANKS[subject]:
        signature = stem(q)
        if q.get('contextId') or signature in unique:
            continue
        # This family in the base generator needs an additional domain check.
        if q['family'] == 'rational_domain':
            continue
        unique.add(signature)
        fix_numeric_choices(q)
        singles[(q['type'], q['difficulty'])].append(q)
    selected = []
    for group in singles.values():
        rng.shuffle(group)
        selected.extend(group[:44])
    by_size = collections.defaultdict(list)
    for block in groups.values():
        signatures = {stem(q) for q in block}
        if len(block) != block[0]['contextSize'] or len(signatures) != len(block) or signatures & unique:
            continue
        unique.update(signatures)
        for q in block:
            fix_numeric_choices(q)
        by_size[len(block)].append(block)
    for blocks in by_size.values():
        rng.shuffle(blocks)
        for block in blocks[:16]:
            selected.extend(block)
    return selected


def main():
    if TARGET.exists():
        print('Private assessment bank already provisioned.')
        return
    seed = secrets.randbits(96)
    rng = random.Random(seed)
    public = {stem(q) for s in SUBJECTS for q in json.loads((ROOT / f'miniapp/data/{s}.json').read_text())}
    arena = json.loads((ROOT / 'miniapp/quiz-data/arena-practice.json').read_text())
    public |= {stem(q) for group in arena['cases'].values() for q in group}
    records = {}
    for index, subject in enumerate(SUBJECTS):
        for batch in range(4):
            generate(subject, seed + 10000 * index + 1000 * batch, rng, batch)
        selected = select(subject, public, rng)
        if not selected or any(stem(q) in public for q in selected):
            raise ValueError(f'Invalid holdout for {subject}')
        for q in selected:
            options = {o['id']: o['text'] for o in q['options']}
            if len(options) != len(set(options.values())) or not q['correctAnswers'] or not set(q['correctAnswers']) <= options.keys():
                raise ValueError(f"Invalid alternatives in {q['id']}")
            q['id'] = 'reward_' + q['id']
        records[subject] = [{field: q[field] for field in FIELDS if field in q} for q in selected]
    output = 'export const PRIVATE_ASSESSMENT_BANK=' + json.dumps(records, ensure_ascii=False, separators=(',', ':')) + ';\n'
    TARGET.write_text(output, encoding='utf8')
    TARGET.chmod(0o600)
    print('Private assessment variants:', ', '.join(f'{subject} {len(rows)}' for subject, rows in records.items()))


if __name__ == '__main__':
    main()
