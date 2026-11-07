# TALAPKER content review — 2026-11-02

The maintained Mini App bank now contains **19,394 practice variants across 16
subjects**, with at least 500 per subject. The release keeps `contentVersion: 3`
and is compatible with the current intensive exam assembly. These counts are
distinct rendered questions after deduplication, not independent curricular
concepts or an official examination bank. This review does not claim teacher
certification, measured learner difficulty, or complete syllabus coverage.

## Concrete defects corrected

1. **Hard composite answers could be guessed from only their first subcase.**
   Single-answer distractors previously changed the first subcase only because
   the exporter retained the first three alternatives. Each two-condition
   question now includes alternatives that invalidate either individual
   condition and both together. Each three-condition question has a different
   wrong alternative for each condition. The same fix applies to shared
   humanities contexts. Their medium tasks now genuinely combine two cases,
   and hard tasks combine three.
2. **Option counts and fixed true rows leaked multi-select answers.** Numeric
   multi-select previously always retained the first correct branch and used
   only upward numeric distractors. Correct rows now vary, correct-key counts
   vary from one to three, and distractors occur in both directions. Every
   numeric/history branch has two choices. Humanities medium multi-select has
   three choices per row and hard has two; the correct row can be absent from
   the displayed options, as permitted by the instruction to check each claim.
3. **Matching options were unbalanced.** All numeric matching rows now have
   exactly three choices, one true and two false, including fractions, negative
   values, zero, and equal values in both rows. Humanities matching also has
   three choices and one correct key per row. Correct numeric key values are
   preserved; false alternatives are no longer cross-row truncation artifacts.
4. **A rational-domain prompt disclosed the actual solution.** Removed the
   selected value from a redundant inequality in the prompt and retained the
   denominator restriction. Independent recomputation confirms the keys.
5. **Reading passages could report more successful answers than the test
   contained.** The described assessment now has 20 tasks; all generated means
   stay within that range. Removed the false blanket statement that initial
   levels differed when some generated initial values were equal.
6. **Kazakhstan's precise calendar-date facts were being omitted.** Included
   exact dated facts such as the 1990 sovereignty declaration and 1991
   independence. Sampling now chooses distinct years, so events from the same
   year cannot create ambiguous chronological orders. Removed obvious year
   leaks from the 1916 and EXPO event names and removed the potentially stale
   word “current” from the 1995 Constitution event.
7. **History's combined order/interval answer did not actually test interval.**
   The displayed distractors now include correct order with a wrong interval.
   History multi-select uses balanced pairs and varied true pairs. Replaced
   the last world-history context question's average historical year with a
   question distinguishing chronology from evidence of direct causation.
8. **Two biology prompts omitted needed model details.** Specified the daily
   production basis in the multi-day energy problem, and specified a complete
   coding region with a start and stop codon in the protein-length problem.
9. Corrected the mathematical-literacy background-reference selection and
   removed grammar-specific difficulty explanations from law/literature
   questions.

## Published manifest

| Subject | Questions | Easy | Medium | Hard |
|---|---:|---:|---:|---:|
| Mathematics | 1,478 | 147 | 660 | 671 |
| Informatics | 1,571 | 110 | 652 | 809 |
| Physics | 1,250 | 110 | 464 | 676 |
| Chemistry | 910 | 75 | 335 | 500 |
| Biology | 798 | 24 | 299 | 475 |
| Geography | 962 | 52 | 409 | 501 |
| Foreign language | 1,325 | 24 | 524 | 777 |
| Law | 1,330 | 24 | 531 | 775 |
| Kazakh language | 1,317 | 24 | 518 | 775 |
| Russian language | 1,294 | 23 | 498 | 773 |
| Kazakh literature | 1,366 | 30 | 548 | 788 |
| Russian literature | 1,373 | 29 | 554 | 790 |
| World history | 1,336 | 30 | 509 | 797 |
| Kazakhstan history | 1,567 | 33 | 348 | 1,186 |
| Mathematical literacy | 767 | 76 | 195 | 496 |
| Reading literacy | 750 | 75 | 300 | 375 |
| **Total** | **19,394** | **886** | **7,344** | **11,164** |

The bank's aggregate difficulty shares differ from the serving blueprint.
All subjects keep easy items at or below 10%; each assembled full exam uses
exactly **12 easy / 48 medium / 60 hard** questions, 120 questions and 140 points.
Short practice uses 1 / 4 / 5. Shared context groups remain complete.

## Verification actually performed

- `python3 scripts/question_bank_v3/generate.py`: passed all generation,
  uniqueness, key-shape, and minimum-count assertions.
- `python3 scripts/question_bank_v3/verify_answers.py`: **3,329 independently
  parsed scalar/context questions**, zero answer mismatches and zero parse
  errors. It does not import generator formulas or the answer-proof file.
- `python3 -m unittest discover -s scripts/question_bank_v3 -p 'test_*.py'`:
  **12 tests passed**. The separate published-data read-back grammar recomputed
  **415 matching and 375 multi-select questions** in mathematics/informatics,
  checked **all 4,740 displayed alternatives**, and found no semantic-key
  discrepancies. This includes false alternatives, not only selected keys.
  Other regression tests cover score bounds, answer leaks, distractor balance,
  per-condition alternatives, calendar dates, and chronology/causation.
- `node --test miniapp/tests/*.test.js`: **49 tests passed**. Content checks
  inspect all 19,394 records, complete reading/context groups, all 12 profile
  combinations over repeated sessions, exact intensive quotas, recent-question
  avoidance, and matching/multi-select partial scoring. This is a structural
  and serving check, not a factual review of every question.

The two independent read-back scopes cover **4,119 distinct questions**. The
remaining questions have structural/export checks and source-level editorial
review, but no independent per-item factual oracle. Numeric distractor
construction is additionally exercised with zero, negative, fractional, and
equal-row results. No credentials, payment details, or user records were read
or changed in this work.

## Material launch limitations

1. **Curricular breadth is still limited.** The Kazakhstan history generator
   uses 35 dated facts over 33 unique years (552–2017), and world history uses
   30 facts (1215–2015). Ancient history, broad eras, causal interpretation of
   primary documents, and many named historical themes are underrepresented.
   Combining these facts into 1,567/1,336 variants does not fill that gap.
2. Language/law content combines 24 English, 24 Kazakh, 23 Russian, and 24 law
   source cases. Literature has 30 source cases per subject, many of which are
   transferable close-reading examples rather than comprehensive work-specific
   analysis. Reading has 225 generated context blocks using 12 settings around
   the same two-group evaluation structure. This creates practice volume, but
   repeated concepts and recognizable wording remain.
3. `easy`/`medium`/`hard` are editorial reasoning categories. More conditions
   and steps support the labels, but no learner pilot has established actual
   difficulty or discrimination. Some numerical tasks tagged hard remain
   routine for a well-prepared learner; some distractors can be rejected through
   qualitative plausibility before doing the full calculation.
4. `source` URLs are broad background references. Some specification URLs were
   assembled from filenames. Their reachability, current version, exact
   objective coverage, and support for each individual question have not all
   been verified. The metadata must not be presented as item-level citation or
   teacher approval.

There is no remaining failing **content assembly or tested answer-key** check.
The above breadth, expert review, and calibration gaps prevent an honest claim
that this is an ideal, comprehensively verified official-exam replacement.
It can be described accurately as an intensive practice bank with editorial
levels and the stated validation scope. This content task did not deploy the
application or alter the frontend, cloud, authentication, or payment systems.
