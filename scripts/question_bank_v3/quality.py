"""Mechanical quality rules for the published practice bank."""
import re
from fractions import Fraction

from core import fmt

PART = re.compile(r'\n([1-3])\) ')
CHOICE = re.compile(r'^([1-3])(?= — |-тармақ: )( — |-тармақ: )(.+)$')
PROBABILITY_ASK = re.compile(r'ықтималды[ғқ][^.?!,]*(?:\?|(?:табыңыз|қандай)\.)\s*$', re.I)
COUNT_ASK = re.compile(r'(?:қаншасы|неше адам|неше бала|неше дара|неше пайыз)', re.I)
FRACTION = re.compile(r'[-−]?\d+(?:/[1-9]\d*)?')
NONNEGATIVE_CUES = {
    'physics': ('Ток күші неше', 'ток күші неше', 'кедергісі неше', 'Тежелу жолы', 'неше ядро қалады'),
    'chemistry': ('молярлық концентрация', 'концентрациясы неше', 'газ массасы', 'газ көлемі'),
    'informatics': ('ең аз неше рет ауыстыру', 'ең аз ауыстыру', 'неше бит?', 'неше байт?'),
    'geography': ('орташа тығыздық', 'су көлемі неше', 'неше тұрғын'),
}



def numeric_groups(question):
    """Pair each stem with the options that answer it."""
    parts = PART.split(question['text'])
    if question['type'] not in ('multipleChoice', 'matching'):
        yield question['text'], [('', option) for option in question['options']]
        return
    prompts = dict(zip(parts[1::2], parts[2::2]))
    for row, prompt in prompts.items():
        options = [
            (match[1]+match[2], option)
            for option in question['options']
            if (match := CHOICE.fullmatch(option['text'])) and match[1] == row
        ]
        yield prompt, options


def answer_domain(subject, prompt):
    if asks_probability(prompt):
        return 'probability'
    if any(cue in prompt for cue in NONNEGATIVE_CUES.get(subject, ())):
        return 'nonnegative'
    return None


def in_domain(value, domain):
    return value >= 0 and (domain != 'probability' or value <= 1)


def asks_probability(prompt):
    last = re.split(r'(?<=[.?!])\s+', prompt.strip())[-1]
    return bool(PROBABILITY_ASK.search(last)) and not COUNT_ASK.search(last)


def fraction(text):
    if FRACTION.fullmatch(text):
        return Fraction(text.replace('−', '-'))
    return None


def probability_alternatives(value):
    """Cover complements and nearby plausible fractions, including endpoints."""
    return [1-value, value/2, (1+value)/2, value*value, 1-value*value,
            Fraction(1,4), Fraction(1,2), Fraction(3,4)]


def alternatives(value, domain):
    if domain == 'probability':
        return probability_alternatives(Fraction(value))
    return [value+step for step in range(1,8)]


def fix_numeric_choices(question):
    """Preserve answer IDs and replace invalid or equivalent false options."""
    for prompt, group in numeric_groups(question):
        domain = answer_domain(question['subject'], prompt)
        parsed = [(prefix, option, fraction(option['text'][len(prefix):])) for prefix, option in group]
        if not domain or not parsed or any(value is None for _, _, value in parsed):
            continue
        correct = {value for _, option, value in parsed if option['id'] in question['correctAnswers']}
        if not all(in_domain(value, domain) for value in correct):
            raise ValueError(f"Out-of-range answer key: {question['id']}")
        used = set(correct)
        for prefix, option, value in parsed:
            if option['id'] in question['correctAnswers']:
                continue
            if not in_domain(value, domain) or value in used:
                if not correct:
                    raise ValueError(f"Missing valid alternatives for composite: {question['id']}")
                candidates = alternatives(next(iter(correct)), domain)
                value = next(v for v in candidates if in_domain(v, domain) and v not in used)
                option['text'] = prefix + fmt(value)
            used.add(value)
    return question
