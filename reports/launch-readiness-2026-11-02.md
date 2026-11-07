# TALAPKER — launch readiness, 2026-11-02

Published: https://talapker-mini-20261028.web.app/?v=7
Telegram entry: https://t.me/talapker_unt_bot/test
Support: https://t.me/ltls777

## Released behavior

- Frontend v7, bank fetch v4; 19,394 practice variants across 16 subjects, every subject above 500. Full exams preserve 120 questions / 140 points and exact 12 easy, 48 medium, 60 hard quotas. Short practice uses 1/4/5.
- Fixed answer leaks, weak composite distractors, uneven matching pools, impossible reading statistics, and missing calendar-date facts. Counts represent distinct variants; they do not measure syllabus coverage.
- Complete full-test payload is saved before credit reservation. A pending start survives post-commit network/storage failures and retries the same session ID. Canceling loading consumes no credit. A different Telegram account cannot activate another account's pending start.
- The cloud atomically binds one new session to one credit, retries initial authentication, creates referrals without first-entry races, and retains all actionable payment requests.
- History is written before marking a test complete. Failed writes retain answers and allow retry. Late answer clicks cannot change expired scores. Shared passages retain their collapsed state, answer/flag/map controls retain focus, malformed stored answers are ignored.
- Profile includes help, @ltls777 support, and /privacy.html. Dates use Kazakh month names. Telegram BackButton uses in-app navigation and closing confirmation is enabled during an exam.

## Evidence

- 73 JavaScript and auth-worker tests: passed.
- 12 Python editorial tests: passed.
- Independent recomputation: 3,329 scalar/context questions and 790 matching/multi-select questions, 4,119 total, zero mismatches. This is a computational check, not expert certification of every subject.
- Google Rules test API: all 65 simulated allow/deny scenarios passed. Source compiled and the rules release succeeded.
- Firebase Hosting release succeeded. All 29 deployed runtime/data files match local SHA-256 hashes; see launch-deployed-verification-2026-11-02.json.
- Public auth API /health answered with ready=true. This proves availability/configuration, not a fresh end-to-end Telegram login.
- Actual-browser smoke check: 390px production home layout, published count, local help contact, free quick-test question loading, selecting 233 for F(14)-F(12), and result showing 1 correct / 9 unanswered. No paid balance or real bank transfer was changed.
- Production mobile proof: ../design/launch-v7-home-mobile.jpg.

## Remaining launch decisions and limits

1. Paid digital test access in a Telegram Mini App is subject to Telegram's Stars requirement: https://core.telegram.org/bots/payments-stars. The user's selected manual Kaspi flow remains implemented; it does not satisfy that platform requirement. A free pilot can exercise the educational flow; do not describe the current paid launch as platform compliant. No real payment smoke check was performed.
2. Content is not a comprehensive or teacher-certified official ҰБТ bank. In particular, Kazakhstan/world-history seeds and humanities seed cases remain narrow despite thousands of combinations. Difficulty labels are editorial, without learner calibration. See launch-content-2026-11-02.md for exact evidence and limits.
3. A real two-person referral registration and a real owner-verified transfer have not been performed in this release. Unit/transaction fixtures cover the logic but do not prove those external end-to-end flows.
4. Tests and results are local to the browser; purchases and rewards are cloud-backed. Clearing local data loses an unfinished test. There is no cross-device exam recovery or automatic bank monitoring.
5. Active payment queues are unpaginated at launch scale. Heavy traffic needs measured capacity, pagination, and abuse controls; no load-test certification is claimed.

## Owner operation

Open the Mini App in the existing LTLS owner account. Profile → Төлемдерді растау displays submitted requests. Verify the exact incoming bank transaction yourself, compare amount and payment code, then enter its unique bank reference and confirm. Do not approve from a customer's screenshot alone. This release never signs into the bank or confirms money automatically.

For a reported content error, collect the subject, question text and screenshot through @ltls777; edit the source generator, rerun generator/editorial tests/independent verifier and the Mini App suite, bump data query version, deploy and compare hashes. Do not manually patch generated answer keys without fixing their source.
