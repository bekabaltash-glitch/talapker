# TALAPKER

## Published Telegram web interface

The maintained Mini App web interface is in [`miniapp/`](miniapp/README.md) and is hosted at https://talapker-mini-20261028.web.app/. It uses the existing question bank and a separate buildless web UI. The Flutter source below is retained. Bot @talapker_unt_bot belongs to the user's LTLS Telegram account. Automatic verified Telegram login, the public verification API and Telegram-only Firestore rules were published on 2026-10-29; a real LTLS login and its initial full-test credit were verified inside Telegram. Email and password forms are removed.

Production-oriented Flutter foundation for a Kazakhstan UNT preparation product. The first profile combination is Mathematics + Informatics. The UI is Kazakh-first with Russian support and an English-ready locale boundary.

## What is implemented

- Premium adaptive Material 3 design with light/dark themes and responsive mobile/web layouts.
- Four-stage onboarding: language, profile combination, target score, and exam date.
- Guest-first dashboard, practice catalog, empty-state analytics, theme and language preferences.
- Official 2026 full-test blueprint: 120 questions, 240 minutes, 140 maximum points.
- Exact subject counts and profile question-type mix (25 single, 5 context, 5 multi, 5 matching).
- Persisted exam state, absolute end-time countdown, 60/30/10/5/1-minute warnings, flags, and navigator.
- Resumable active tests plus working quick, daily, and subject-practice modes.
- Exact-set scoring, animated results, subject breakdown, and explanation-led mistake review.
- Local attempt history, streaks, real dashboard progress, score history, subject mastery, and conservative score forecasting.
- Adaptive smart study route that recalculates the daily workload, weakest-subject focus, target-score gap, and weekly mock cadence from real attempt history.
- Repository/service architecture, Riverpod state, local demo repository, Firebase repository boundary.
- Five 2026 specification JSON files and a validated 3,200-question draft generation pipeline.
- Three generated full-exam fixtures whose distributions and 140-point totals are validated.
- Adaptive topic selection, reporting service, protected review screen, Firestore/Storage rules and indexes.
- Server-authoritative exam submission Cloud Function; clients cannot write scores, achievements, stats, or leaderboard values.

Generated questions are original practice material. The project never claims that they are official, leaked, past, or future UNT questions. Bulk-generated items enter Firestore as inactive `needs_review` drafts; a reviewer must approve each item before it can be served.

## Run locally

1. Install Flutter 3.44 or newer.
2. Run `flutter pub get`.
3. Run `flutter run` for the offline demo.

The offline demo does not need Firebase credentials. To use Firebase:

1. Create Android, iOS, and web apps in a Firebase project.
2. Run `flutterfire configure` (this creates project-specific configuration files; none are committed here).
3. Enable Authentication (Phone and Google), Firestore, Storage, Analytics, and Crashlytics.
4. Deploy rules and functions with `firebase deploy`.
5. Start with `flutter run --dart-define=USE_FIREBASE=true`.

The iOS runner can be generated on macOS with `flutter create --platforms=ios .`; all Dart UI and service code is platform-neutral.

## Android release signing

Debug builds are immediately runnable. For a Play Store build, copy
`android/key.properties.example` to `android/key.properties`, point it to a
private upload keystore, and replace every placeholder. The release build never
falls back to the insecure debug signing key.

```text
flutter build appbundle --release --dart-define=USE_FIREBASE=true
```

Keep `key.properties`, the keystore, Firebase configuration files, and service
account credentials out of source control.

## Generate and import content

```text
dart scripts/seed_questions/generate.dart
cd scripts/seed_questions
npm install
cd ../..
node scripts/seed_questions/seed_firestore.mjs
```

The generator checks required fields, unique IDs, normalized exact duplicates, duplicate option text, answer membership, explanations, curriculum objectives, subject counts, and full-exam point totals. Mathematical/programming templates compute the keyed answer from the same deterministic inputs; production approval remains a separate human gate.

## Firebase data boundary

- Public clients only read active, approved questions.
- Correct answers are used by the secure submission function for synced exams. For a higher-security release, serve per-attempt question projections without `correctAnswers` through a callable endpoint rather than direct question reads.
- Clients may only write an unfinished attempt and their limited profile fields.
- Topic/question statistics, achievements, final scores, and leaderboard rows are server-owned.
- Admin writes require the `admin: true` custom claim.

## Official specification sources

- [2026 UNT format](https://testcenter.kz/?page_id=23360)
- [National Testing Center preparation and specification hub](https://new.testcenter.kz/?page_id=23376)
- [2026 Mathematics specification](https://new.testcenter.kz/wp-content/uploads/2025/10/09_%D0%9C%D0%B0%D1%82%D0%B5%D0%BC%D0%B0%D1%82%D0%B8%D0%BA%D0%B0_%D0%BA%D0%B0%D0%B7.pdf)
- [2026 Informatics specification](https://new.testcenter.kz/wp-content/uploads/2025/10/28_%D0%98%D0%BD%D1%84%D0%BE%D1%80%D0%BC%D0%B0%D1%82%D0%B8%D0%BA%D0%B0_%D0%BA%D0%B0%D0%B7.pdf)
- [2026 Mathematical literacy specification](https://new.testcenter.kz/wp-content/uploads/2025/10/07_%D0%9C%D0%B0%D1%82%D0%B5%D0%BC%D0%B0%D1%82%D0%B8%D0%BA%D0%B0%D0%BB%D1%8B%D2%9B-%D1%81%D0%B0%D1%83%D0%B0%D1%82%D1%82%D1%8B%D0%BB%D1%8B%D2%9B.pdf)
- [2026 Reading literacy specification](https://new.testcenter.kz/wp-content/uploads/2025/10/00_%D0%9E%D2%9B%D1%83-%D1%81%D0%B0%D1%83%D0%B0%D1%82%D1%82%D1%8B%D0%BB%D1%8B%D2%93%D1%8B_%D0%BA%D0%B0%D0%B7.pdf)
- [2026 History of Kazakhstan specification](https://new.testcenter.kz/wp-content/uploads/2025/10/22_%D2%9A%D0%B0%D0%B7%D0%B0%D2%9B%D1%81%D1%82%D0%B0%D0%BD-%D1%82%D0%B0%D1%80%D0%B8%D1%85%D1%8B.pdf)

Specification JSON records the source URL and verification date so future curriculum changes are auditable.
