"""Export the individual cases that Quiz Arena uses as one-skill questions."""

import json

from reasoning import CASES

# The Russian literature source reuses the Kazakh literary examples. Keep the
# Russian course grounded in the actual works from its own authored bank.
SUBJECTS = (
    'law', 'foreignLanguage', 'kazakhLanguage', 'russianLanguage', 'kazakhLiterature',
)

payload = {}
for subject in SUBJECTS:
    payload[subject] = [
        {
            'id': f'arena_case_{subject}_{index + 1}',
            'subject': subject,
            'topic': topic,
            'family': f'arena_case_{subject}_{index + 1}',
            'type': 'singleChoice',
            'difficulty': 'medium',
            'text': prompt,
            'options': [
                {'id': 'ABCD'[i], 'text': text}
                for i, text in enumerate([answer, *alternatives])
            ],
            'correctAnswers': ['A'],
            'explanation': explanation,
        }
        for index, (prompt, answer, alternatives, explanation, topic)
        in enumerate(CASES[subject])
    ]

print(json.dumps(payload, ensure_ascii=False))
