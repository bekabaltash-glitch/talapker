# TALAPKER Mini App

Public URL: https://talapker-mini-20261028.web.app/

This is the maintained, buildless web interface for the Telegram Mini App. The
earlier Flutter source and archived Flutter web distribution remain in the repo.
The web interface uses the existing question bank, full-exam blueprint and
versioned partial-credit scoring. Flutter is not required to update this interface.

## Run and test

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory miniapp
cd miniapp
pnpm install
pnpm test
```

There are no production package dependencies. Firebase's browser SDK is loaded
from Google's version-pinned CDN independently of free local practice. The public
Firebase web configuration belongs in `firebase-config.js`; it is not a server
credential. Service-account keys and bot tokens must never be placed here.

## Behavior

- Dashboard prioritizes full, daily, short, subject and mistake-review tests.
- The interface uses white surfaces, compact rows, system typography and a single
  blue accent. Test entry stays first; referral links and credits appear before
  the explanation on the invitation screen. Decorative hero artwork is removed.
- Full-test packages are 1 for 200 KZT, 5 for 800 KZT (20% off), 10 for
  1,400 KZT (30% off), and 20 for 2,400 KZT (40% off).
- Manual bank-transfer requests have a unique TP code, an immutable price quote,
  and one active checkout per account. Claiming payment never adds credit.
  The bot owner's verified LTLS account reviews requests under Profile →
  «Төлемдерді растау». Approval requires the actual bank-operation reference and
  writes the approval, unique bank ledger and purchased package atomically.
  No bank login, SMS access or Kaspi Pay account is used. Real bank receipt is
  checked by the human owner, not inferred from a customer message or screenshot.
- Receiving-card details live in Firestore `settings/manualPayments`, readable
  only by verified Telegram users. They are not in source or client HTML; the
  screen masks all but the last four digits and offers an explicit copy action.
  The recipient's name is not stored or shown by TALAPKER. Kaspi controls the
  recipient information displayed in its own transfer-confirmation screen.
- Purchased tests have individually redeemable slots. Slot range and single-use
  redemption are enforced independently by Firestore rules. Payment records,
  bank references and granted packages cannot be overwritten through the app.
- Full tests preserve the 120-question, 240-minute, 140-point blueprint for all
  12 existing profile combinations. Short tests remain free.
- New guests receive one local full test. New registered accounts receive one
  account-bound full-test credit. A first verified Telegram Mini App entry through a referral grants the
  inviter one extra full-test credit.
- Shared URLs use `https://t.me/talapker_unt_bot/test?startapp=ref_<UID>`. Attribution is recorded only
  when a new member is created, then immutable. Invalid codes are ignored.
- A referral reward is an immutable document keyed by the referred account's UID.
  Firestore requires a server-signed `telegram` claim and matching attribution. Credit redemptions
  are also immutable and keyed by credit ID; client transactions prevent races.
  The server validates Telegram production Ed25519 signatures before issuing an
  app-specific Firebase custom identity. A Telegram account is the referral unit.
- Motivation appears after each elapsed hour or when moving away from a fully
  answered subject. It is dismissible, does not pause the timer, remembers shown
  milestones on reload, and can be disabled in Profile.
- Results show actual subject points, correct/incorrect/unanswered counts, weak
  topics below 70%, explanations, and topic-specific follow-up tests. Sparse topic
  samples are labeled. Attempts and active answers stay in browser storage;
  referral credits stay in Firestore. Three recent detailed attempts and up to
  50 summaries are retained. Previous Flutter summaries are imported when present.
- Generated questions remain draft practice content awaiting editorial review.

## Firebase activation and deployment

Project: `talapker-mini-20261028`.
Firestore `(default)` is in `europe-west3` on its free tier.

Firebase Authentication has been initialized. Automatic verified Telegram login,
the separate public verification API and Telegram-only Firestore rules were
published on 2026-10-29. Email/password UI has been removed. The real LTLS account
signed in inside Telegram and displayed its initial full-test credit.
See `telegram-api/README.md` for the server and deployment details.

Deploy from the repository root:

```sh
firebase deploy --only hosting,firestore:rules --project talapker-mini-20261028
```

Only the `miniapp/` public assets are hosted. Tests, dependency files, README and
rules are excluded. The root `firebase.json` points at `miniapp/firestore.rules`.
The app does not need Firebase Functions or a paid billing plan for this design.

## Telegram

Bot @talapker_unt_bot was created in the user's LTLS Telegram account. Its menu
button «Тесттерді ашу» opens the Firebase URL. BotFather `/newapp` registered the
direct-link Mini App with short name `test`, Kazakh description and the 640×360
cover from `design/telegram-app-preview.png`. Its public Telegram URL is
https://t.me/talapker_unt_bot/test. Entry and referral links share the configuration
in `telegram-config.js`. The Telegram SDK expands the viewport and enables
closing confirmation. The first-launch Terms were accepted with explicit user
approval; end-to-end signed login was verified in the native Telegram app.
The bot profile's separate Main Mini App slot is not used by this named app.

## Verification limits

Forty local Mini App tests exercise the UI, scoring, motivation and manual
payment lifecycle; the unchanged Telegram API has its separate ten-test suite.
Forty-nine remote Firebase Rules cases verify access control, immutable attribution,
one reward per friend, single-use credits, exact package quotes, administrator
approval, atomic ledgers, duplicate receipts and package redemption boundaries.
These use simulated authentication and do not create real bank payments. Real
LTLS login and its welcome credit were verified inside Telegram; screenshots are
in `design/telegram-minimal-home.png` and `design/telegram-minimal-referral.png`.
A second person's live referral registration has not been performed. Its access
control is covered by the Rules tests; no invitations were sent to other people.

The published manual checkout was exercised inside Telegram using the LTLS
account: a 20-test / 2,400 KZT quote and unique payment code were created, the
receiving card remained masked, and the unpaid test request was canceled. No bank
transfer, payment approval or paid-credit grant was performed against production.
Package and checkout screenshots are in `design/telegram-test-packages.png` and
`design/manual-payment-request.png`.


## Interface update — 2026-10-31

Version 5 keeps the test-first minimal interface, with a clear full-exam card,
four free practice formats, readable mobile text and full-row secondary links.
An unfinished test has its own resume card naming its actual format and progress.
The exam now has a question-map dialog on every screen size, with unanswered and
flagged filters, an unanswered-review path before completion, and fixed mobile
previous/next controls. Navigation and filtering preserve saved answers and the
original deadline. Nested payment and materials pages include an explicit back link.

Editable Figma reference (home and exam screens):
https://www.figma.com/design/Wx7twoJoSVNdWfocNkVnAJ?node-id=4-129
It contains editable text, auto-layout frames, reusable practice-card instances,
and imported button instances; it contains no full-screen raster UI.

Browser verification used the local application at 320px and 390px mobile widths
and 1280px desktop width. The mobile question layout was corrected to prevent
horizontal overflow from long subject tabs. Existing payment/rules behavior was
not changed. Proof: `design/ui-v5-home-mobile.png`,
`design/ui-v5-exam-mobile.png`, and `design/figma-ui-v5.png`.


## Content v3 — 2026-10-31

The maintained Mini App serves 19,394 structured practice variants after the 2026-11-02 corrections
across 16 subjects (750–1,571 per subject), generated by `scripts/question_bank_v3/`.
The legacy assets/question_bank Dart bank is archived and is not the served source.
Run the Python generator, independent verifier, then Mini App tests before deploying.

The intensive full-exam blueprint is 10% easy / 40% medium / 50% hard, explicitly
labeled as strengthened practice. It preserves 120 questions / 140 points, with
reading blocks of 2/3/5 and one five-question context per profile subject.
Question types and difficulty are both constrained. Four options are shown for
single-answer tasks and six for multiple/matching. New attempts use scorer v2
partial credit, while resumed legacy attempts keep scorer v1. Recent IDs stay on
the device; selection prefers unseen items and may reuse after available items
are exhausted. Full question inventory is visible under the home card.

`data/catalog.json` is generated metadata; exclude it from generic bank scans.
App and data URLs are versioned to avoid mixing cached v2 banks with the new builder.
The content has agent editorial/computational checks, without a claim of teacher
certification or empirical difficulty calibration. See reports/content-v3-release.md.


## Launch hardening — 2026-11-02

Frontend v7 and bank query v4 were published with the `testStarts` Firestore rules.
A full session is durably staged before a credit is reserved; retries use the same
session ID. Canceling question loading never reserves a credit. A failed result
write retains the resumable test. Invalid stored answer shapes are discarded.
Authentication can retry without reloading a failed ES module. Shared-text
collapse and focus survive answer renders. Telegram BackButton returns through
in-app navigation and closing confirmation is limited to the exam.

Support: https://t.me/ltls777. Profile includes help and /privacy.html explaining
local test history, Telegram login, referral/payment records, and data requests.

Validation: 73 JavaScript/auth tests, 12 Python editorial tests, and 65 remote
Firestore rules scenarios passed. 4,119 questions were independently recomputed.
No real transfer was approved or test credit granted in launch verification.
See reports/launch-readiness-2026-11-02.md for practical launch limitations.
