# TALAPKER v3 authoring

Run `python3 scripts/question_bank_v3/generate.py` from the repository root, then
`python3 scripts/question_bank_v3/verify_answers.py`,
`python3 -m unittest discover -s scripts/question_bank_v3 -p 'test_*.py'`, and
the Mini App tests.
The exporter writes only miniapp/data and generated reports. Legacy Flutter
drafts and user records are not changed. It refuses a bank under 500 questions.

Levels select different reasoning models, not a periodic item index. Reading
and context groups are atomic. Deduplication is independent of option order.
The serving bank, catalog and answer proof IDs must be generated together.

These are original parameterized and combinatorial practice variants, not
independent curricular concepts or official exam items. Editorial review is
performed by the agent; `empiricalCalibration=false` remains explicit.
Proofs provide reproducibility, and the independent checker does not reuse them.
Subject-expert review and learner pilots remain distinct external validation.

The `source` URLs are background references chosen by subject or family. Some
specification links were constructed from filenames; neither their filenames
nor the presence of a URL establishes that a particular question is covered by
that document. They are not item-level citations or proof of curricular
completeness. The launch review documents actual coverage and unchecked areas
in `reports/launch-content-2026-11-02.md`.

The 2026 specification index uses the official numbered rows in
`spec_2026/sources.json`. Anchor drills are in the subject files and
supplemental skills in `additional.txt`. Keep the ordered anchor rows in place
when adding supplemental questions so existing IDs stay stable. The generated
`miniapp/specification-2026.js` links each row to gradeable practice IDs.
The report in `reports/unt-specification-2026-coverage.md` explains the scope
and distinguishes numbered-row coverage from exhaustive coverage of material
named inside a row.
