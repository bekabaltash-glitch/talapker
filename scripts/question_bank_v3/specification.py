"""Add original drills, keyed to numbered rows in the 2026 UNT specifications."""
import json
from pathlib import Path

from core import BANKS, ROOT, item

FOLDER = Path(__file__).with_name('spec_2026')


def load_specification_drills():
    sources = json.loads((FOLDER / 'sources.json').read_text())
    specification = {}
    for subject, source in sources.items():
        units = []
        lines = (FOLDER / f'{subject}.txt').read_text().splitlines()
        if len(lines) != source['rows']:
            raise ValueError(f'{subject}: expected {source["rows"]} specification rows')
        for number, line in enumerate(lines, 1):
            label, level, prompt, key, a, b, c, explanation = (
                value.strip() for value in line.split('|')
            )
            if not all((label, prompt, key, a, b, c, explanation)):
                raise ValueError(f'{subject} {number}: incomplete question')
            if level not in {'medium', 'hard'}:
                raise ValueError(f'{subject} {number}: unsupported drill level')
            text, _, context = prompt.partition(' ~ ')
            topic = f'unt26_{subject.lower()}_{number:02d}'
            question = item(
                subject, f'authored_{topic}', level, text, key, [a, b, c],
                explanation, topic, context=context or None,
            )
            question['curriculumObjective'] = label
            question['specification'] = {'year': 2026, 'row': number}
            units.append({'id': topic, 'number': number, 'label': label, 'questionId': question['id']})
        specification[subject] = {'source': source['url'], 'topics': units}
    for line in (FOLDER / 'additional.txt').read_text().splitlines():
        subject, number, level, text, key, a, b, c, explanation = (
            value.strip() for value in line.split('|')
        )
        unit = specification[subject]['topics'][int(number) - 1]
        ids = unit.setdefault('additionalIds', [])
        question = item(
            subject, f'authored_{unit["id"]}_{len(ids) + 2}', level, text, key, [a, b, c],
            explanation, unit['id'],
        )
        question['curriculumObjective'] = unit['label']
        question['specification'] = {'year': 2026, 'row': unit['number']}
        ids.append(question['id'])
    add_applied(specification)
    add_practice(specification, (FOLDER / 'practice.txt').read_text().splitlines(), 32000)
    for path in sorted((FOLDER / 'sets').glob('*.txt')):
        rows = (f'{path.stem}|{line}' for line in path.read_text().splitlines()
                if line.strip() and not line.startswith('#'))
        add_practice(specification, rows, 33000)
    return specification


def add_practice(specification, rows, base):
    """Keep sample numbers stable within each subject, independent of file order."""
    seen = set()
    for line in rows:
        if not line or line.startswith('#'):
            continue
        subject, row, number, level, prompt, key, a, b, c, explanation = line.split('|')
        info = specification[subject]
        row, number = int(row), int(number)
        if not 1 <= row <= len(info['topics']) or not 1 <= number <= 40:
            raise ValueError(f'{subject}: invalid topic or task number {row}/{number}')
        if (subject, number) in seen:
            raise ValueError(f'{subject}: repeated task {number}')
        seen.add((subject, number))
        unit = info['topics'][row - 1]
        text, _, passage = prompt.partition(' ~ ')
        if not all((text, key, a, b, c, explanation)) or (subject == 'reading' and not passage):
            raise ValueError(f'{subject}: incomplete task {number}')
        q = item(subject, f'authored_{unit["id"]}_practice_{number if base == 32000 else base + number}', level,
                 text, key, [a, b, c], explanation, unit['id'], context=passage or None,
                 source=info['source'], release_id=f'{subject}_v3_{base + number:05}',
                 proof={'kind': 'editorial', 'value': key})
        q['curriculumObjective'] = unit['label']
        q['specification'] = {'year': 2026, 'row': row}
        unit.setdefault('additionalIds', []).append(q['id'])


def write_specification(specification):
    families = json.loads((FOLDER / 'practice-families.json').read_text())
    for subject, info in specification.items():
        questions = BANKS[subject]
        published_ids = {question['id'] for question in questions}
        for unit in info['topics']:
            if unit['questionId'] not in published_ids:
                raise ValueError(f'{unit["id"]}: anchor question missing from final bank')
            relevant = families.get(subject, {}).get(str(unit['number']), [])
            # Select a few established variants per skill without editing their IDs or topics.
            by_family = {family: [] for family in relevant}
            for question in questions:
                if question['family'] in by_family and not question.get('mixedTopics') and not question.get('contextId'):
                    by_family[question['family']].append(question['id'])
            linked = [ids[n] for n in range(3) for ids in by_family.values() if len(ids) > n]
            authored = [unit['questionId'], *unit.pop('additionalIds', [])]
            if not set(authored) <= published_ids:
                raise ValueError(f'{unit["id"]}: a supplemental question was removed')
            unit['practiceIds'] = authored + linked[:max(0, 10 - len(authored))]
    payload = json.dumps(specification, ensure_ascii=False, separators=(',', ':'))
    path = ROOT / 'miniapp/specification-2026.js'
    path.write_text('// Generated by scripts/question_bank_v3/generate.py.\n'
                    'export const UNT_SPECIFICATION = ' + payload + ';\n')


OPEN = {
    'algebra': ('https://math.libretexts.org/Bookshelves/Algebra/Algebra_and_Trigonometry_1e_%28OpenStax%29/05%3A_Polynomial_and_Rational_Functions/5.01%3A_Quadratic_Functions/5.1E%3A_Quadratic_Functions_%28Exercises%29',
                'OpenStax, Algebra and Trigonometry, 5.1E, LibreTexts'),
    'physics': ('https://phys.libretexts.org/Bookshelves/College_Physics/College_Physics_1e_%28OpenStax%29/07%253A_Work_Energy_and_Energy_Resources/7.E%253A__Work_Energy_and_Energy_Resources_%28Exercise%29',
                'P. P. Urone, R. Hinrichs, K. Dirks, M. Sharma, OpenStax, College Physics, 7.E, LibreTexts'),
}


def add_applied(specification):
    """Keep supplementary IDs independent of the generated variant counts."""
    for n, line in enumerate((FOLDER / 'applied.txt').read_text().splitlines(), 1):
        subject, row, level, origin, text, key, a, b, c, explanation = line.split('|')
        assert origin in {*OPEN, 'original', 'abai'} and level in {'medium','hard'}
        info = specification[subject]
        unit = info['topics'][int(row)-1]
        source = info['source']
        if origin in OPEN:
            source, author = OPEN[origin]
            explanation += f'\n\n{author} · CC BY 4.0. TALAPKER есептің шартын, сандарын және жауап нұсқаларын бейімдеді.'
        elif origin == 'abai':
            source = 'https://abai.kz/post/6.'
        context = None
        if subject == 'reading':
            context, text = text.split(' ~ ', 1)
        q = item(subject, f'authored_applied_{n:03}', level, text, key, [a,b,c],
                 explanation, unit['id'], source=source, context=context,
                 release_id=f'{subject}_v3_{30000+n:05}',
                 proof={'kind':'editorial','value':key})
        if origin in OPEN:
            q['license'] = 'https://creativecommons.org/licenses/by/4.0/'
        q['curriculumObjective'] = unit['label']
        q['specification'] = {'year':2026, 'row':int(row)}
        unit.setdefault('additionalIds', []).append(q['id'])

    for subject in ('history','reading'):
        add_passages(specification, subject)


def add_passages(specification, subject):
    blocks = (FOLDER / f'{subject}_cases.txt').read_text().strip().split('@')[1:]
    for n, block in enumerate(blocks):
        header, *tasks = block.strip().splitlines()
        size = len(tasks)
        if subject == 'history':
            row, source, context = header.split('|')
            assert size == 5
            levels = ['medium']*2 + ['hard']*3
        else:
            row, context = header.split('|')
            source = specification[subject]['source']
            low, high = {2:(60,100),3:(100,150),5:(150,350)}[size]
            assert low <= len(context.split()) <= high
            levels = {2:['easy','medium'],3:['medium','medium','hard'],5:['medium']+['hard']*4}[size]
        unit = specification[subject]['topics'][int(row)-1]
        for i, line in enumerate(tasks):
            text, key, a, b, c, explanation = line.split('|')
            q = item(subject, f'authored_{subject}_case_{n}', levels[i],
                     text, key, [a,b,c], explanation, unit['id'], kind='contextSingle' if subject=='history' else 'singleChoice',
                     context=context, context_id=f'{subject}_case_{n}', context_size=size,
                     position=i, source=source, proof={'kind':'editorial','value':key},
                     release_id=f'{subject}_v3_{31000+5*n+i:05}')
            q['curriculumObjective'] = unit['label']
            q['specification'] = {'year':2026, 'row':int(row)}
            unit.setdefault('additionalIds', []).append(q['id'])
