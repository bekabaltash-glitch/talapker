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

- TALAPKER Plus combines error analysis and 5 full exams per Almaty calendar day,
  for 1,000 KZT per 30 days. Pro includes 10 daily exams for 2,000 KZT per 30 days.
  Earlier purchases keep their original tier and remaining time. Daily usage is shared across devices and starts count
  once; unused allowance does not accumulate. Active subscribers use daily slots
  while prepaid credits are retained for after the subscription.

- Home (`homeView()` in `app.js`) shows, in order: one yellow next action (an unfinished test or quiz,
  a friend's challenge, or the next path step), four sections (full exam, quiz, topics, mistakes) and
  the current unit of the path in one line, which opens the path page.
- The learning path (`pathPage()`, `path.js`) is its own page. Each step has five checked questions from the
  next topics of one subject; a unit takes one step from each of the learner's five
  subjects and ends with the full exam. Three right answers complete a step. Progress is
  kept with the topic progress (`talapker_topicRoad_<owner>`, stage `step`). Steps are never locked.
  For a signed-in learner it is also part of the study plan (`members/{uid}/preferences/studyPlan`,
  field `road`): `mergeRoad()` keeps the best result of every device. Guest progress stays in the browser.
- There is no bottom bar. «Барлығы» in the header opens every section, and the cards that
  used to follow the home choices are on the «Басқа бөлімдер» page (`moreView()` in `app.js`).
- `ui.css` loads last and holds the interface style, which follows a printed answer
  sheet: pale paper, petrol ink, graphite circles for progress, and one yellow
  action per screen. Headings use Geologica and text uses Golos Text (Google Fonts),
  with system fonts as the fallback.
- A first visit opens the entry page (`welcome()` in `rise.js`). Returning learners,
  shared links and deep links skip it; Profile → «Кіріспе бет» opens it again.
  To change the photo on the entry page, replace `hero.webp` and raise its
  `?v=` in `rise.js`.
- Light, dark and "same as the phone" are set in Profile and stored on the device (`talapker_appearance`).
  They apply to the free classic design; `CLASSIC_DARK` in `companion/model.js` holds the dark colours and
  `appearance.js` picks the mode before the first paint. A bought or free palette keeps its own colours.
- `showPromo()` in `app.js` opens the launch poster (`promo.webp`) over the home or entry
  page on each launch. It is skipped when there is unfinished work or a shared link.
- «Басқа бөлімдер» order: score and goal, today's plan, daily five, profile
  subjects, lessons, news, gift goal. Extra practice, games, and tokens and
  subscriptions stay in collapsed sections below. Referral links and credits appear
  before the explanation on the invitation screen.
- Full-test packages are 1 for 200 KZT, 5 for 800 KZT (20% off), 10 for
  1,400 KZT (30% off), and 20 for 2,400 KZT (40% off).
- Checkout opens a support request with a unique TP code, a fixed price quote,
  and one active request per account. The learner opens the support chat with
  the package, request code, and TALAPKER ID in a draft. The bot owner's
  verified LTLS account can review requests under Profile → «Төлемдерді растау».
  Approval after verifying the actual transaction records the reference and
  grants the purchased package atomically. Previously created transfer
  requests remain available for review.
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

Bot @talapker_unt_bot has a menu button «Тесттерді ашу» that opens the Firebase
URL. BotFather `/newapp` registered the direct-link Mini App with short name
`test`, a Kazakh description and a 640×360 cover. Its public Telegram URL is
https://t.me/talapker_unt_bot/test. Entry and referral links share the configuration
in `telegram-config.js`. The Telegram SDK expands the viewport and enables
closing confirmation. The first-launch Terms were accepted with explicit user
approval; end-to-end signed login was verified in the native Telegram app.
The bot profile's separate Main Mini App slot is not used by this named app.

## Home and Miu

The home screen opens with Test and Quiz. Study, live rooms and competitions
remain one tap away. Expand «Прогресс және бонустар» for missions, account
progress, subject choices and referral offers.

Miu keeps its care, XP, coins and owned themes in this browser under the
current account. Games grant companion XP and coins. Completed lessons,
answered tests, quizzes and companion games mark the local weekly streak in
Asia/Almaty. The companion shop uses the local coins. The TALAPKER token
wallet continues to use the existing Firebase ledger.

## Verification limits

Forty local Mini App tests exercise the UI, scoring, motivation and manual
payment lifecycle; the unchanged Telegram API has its separate ten-test suite.
Forty-nine remote Firebase Rules cases verify access control, immutable attribution,
one reward per friend, single-use credits, exact package quotes, administrator
approval, atomic ledgers, duplicate receipts and package redemption boundaries.
These use simulated authentication and do not create real bank payments. Signed
login and the welcome credit were verified inside Telegram.
A second person's live referral registration has not been performed. Its access
control is covered by the Rules tests; no invitations were sent to other people.

The published manual checkout was exercised inside Telegram using the LTLS
account: a 20-test / 2,400 KZT quote and unique payment code were created, the
receiving card remained masked, and the unpaid test request was canceled. No bank
transfer, payment approval or paid-credit grant was performed against production.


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
horizontal overflow from long subject tabs.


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


## Review subscription — 2026-11-16 (historical; combined in v11)

The separate review30 offer costs 2,990 KZT for 30 days. It is a quantity-zero
approved purchase, so it grants review time and no test credits. Existing payment
quote, immutable bank-reference deduplication, and atomic owner approval apply.
Review time is calculated from server-timestamped immutable purchases; early
renewals stack remaining time and late renewals start from their approval date.
Scores, weak topics and the student's selected answers remain free. Correct keys
and explanations are absent from locked review DOM, including historical results.
Authentication failure, cached purchase snapshots and expiry fail closed.

Security boundary: this release implements the subscription UI/entitlement gate.
The current public question JSON and local attempt snapshots still contain answer
keys for offline client grading, so a technical user can bypass the gate. A hard
content paywall requires server grading and private answer storage, with migration
of public datasets and the offline/guest flows. Do not market this as secure DRM.
No real subscription purchase, bank approval or grant was performed in validation.


## Coins and prize shop — 2026-11-16

Frontend v9 adds the Coins tab, referral/exam earnings, an immutable transaction
ledger, digital exchanges, a real prize catalog and owner fulfillment controls.
New referral rewards are coinOnly=true (+20); legacy +1-test grants remain usable.
The server grades full canonical 120-question/140-point exams: 112/126/133+ scores
earn 10/20/30 coins, at most one claim per Almaty day and once per attempt. Exam
registration is immutable and tied to a reserved test credit; only signed claim
attestations can create exam coin events. No IAM roles or signing secret changed.

100 coins buys one full test; 250 buys seven review days. Physical prizes are
added/edited/hidden by the owner, with frozen order price, atomic stock/debit,
one-time refunds, order status and history. Stock decrements and debits must be
paired with the new order; clients cannot mint balances or grant themselves
subscriptions. Digital exchanges grant entitlements once and need no owner action.
Coins cannot be purchased, transferred or cashed out. No fabricated physical
prizes, inventory or coin balances are seeded. Owner support is @ltls777.

API publication returned the new live origin
https://talapker-telegram-api.jorahamyaibella1.chatgpt.site; telegram-config.js uses it.
The Site identity and existing runtime secrets are retained. Worker version 2
source commit: 3ee849076fe0412c6c19e2ebdb57929508acd2f7.

Anti-cheating limit: server grading rejects a forged numeric score, but the
existing public answer bank remains accessible. The system does not establish
proctoring or prevent multiple real Telegram accounts. Physical rewards require
owner review; monitor abuse and prize economics before stocking valuable goods.

## Бірге дайындалу — v10 (2026-11-17)

«Барлығы» мәзіріндегі «Сабақ пен дуэль» бөлімі бес жаңа мүмкіндікті ашады:

- Жеке күнделікті бес сұрақ соңғы әлсіз тақырыпқа негізделеді; сол тақырыптың соңғы жеке жаттығуына үш күн өткенде қайта тексереді. Сұрақ саны аз болғандықтан өсім алдын ала көрсеткіш ретінде көрсетіледі.
- Жеті аяқталған күнге 30 монета. Үзіліс күндерді өшірмейді, әрбір жеті күндік цикл тағы сыйлық береді. Күн Алматы уақытымен есептеледі. Күнделікті бес сұрақтың бәріне жауап беру керек; сыйлық сервер растаған нәтижемен бір транзакцияда ғана жазылады.
- Достық дуэль: бір пән, ортақ 10 сұрақ, әр қатысушыға 10 минут, шақыру жеті күнге жарайды. Бір бос орынға бірінші қосылған дос кіреді. Сервердегі басталу уақытын қайта ашу өзгертпейді. Ортақ нәтижелер тек екеуі де аяқтаған соң оқылады; дұрыс жауаптар қосымша белсенді талдау жазылымын қажет етеді.
- Оқу тобы: иесі топ пен ортақ он сұрақтық тапсырма құрады, сілтемемен қосылуды ашып/жаба алады. Тапсырмаға 20 минут беріледі. Мүшелер бір-бірінің ортақ тапсырма аттарын, балын және уақытын көреді; жеке тарих берілмейді. Қатысушы топтан шыға алады. Бұрынғы ортақ нәтиже топта қалады. Топ иесі топтан шықпайды, қосылуды жаба алады.
- Нәтиже карточкасы: PNG сурет, жүктеу сілтемесі, қолдау бар құрылғыда файлмен бөлісу және Telegram-да чат таңдау. Сурет дайын болғанда алдын ала көрсетіледі. Хабар автоматты жіберілмейді.

Топ рейтингі дүйсенбі–жексенбі аралығындағы тапсырмалардан есептеледі. Ең жоғары нәтиже пайызбен; өсім кемінде екі тапсырманың алғашқы және соңғы пайыздарының айырмасы. Тақырыптар әртүрлі болуы мүмкін екені интерфейсте көрсетілген. Дуэльде алдымен балл, тең болса сервер өлшеген уақыт салыстырылады.

`growth-model.js` — күн/апта, сілтемелер, сұрақ таңдау және рейтинг; `growth.js` — рұқсатпен оқылатын Firestore әрекеттері. `/api/training-result` Firebase тұлғасын тексеріп, өзгермейтін сұрақтар тізімін сол адамның Firebase токенімен оқиды және канондық жауап кілттерімен бағалайды. Қол қойылған қысқа мерзімді растаусыз ортақ нәтиже/марафон күні жазылмайды. Жауаптар рейтинг құжаттарына сақталмайды.

Бес сұраққа және дуэльге 10 минут; топ тапсырмасына 20 минут. Автоаяқталған нәтижені жеткізуге қосымша бір минут бар. Ескі/аяқталмаған нәтижелер құрылғыда қалады, бірақ мерзімі өткен соң марафонға не ортақ рейтингке қабылданбайды. Күн ауысқанда аяқталмаған бес сұрақ жаңа күнге сыйлық бермейді.

Тексеру: 113 жергілікті тест және Firebase Rules сервисіндегі 155 allow/deny сценарийі. Браузерде 390×844 интерфейс пен нақты canvas PNG көрінісі тексерілді. Екі шынайы Telegram аккаунтымен қатар тест жүргізілген жоқ; тірі пайдаланушыға, балансқа немесе топқа жасанды QA жазбасы қосылмады.

Қалған сенім шегі: сұрақтар мен дұрыс жауаптар бастапқы клиент банкіне кіреді. Сервер жалған баллды қабылдамайды, бірақ жауап кілтін іздеу не сырттан көмек алуды анықтайтын прокторинг жоқ. Бұл жаттығу жарысы, ресми бақыланатын емтихан емес.


## Combined subscription — v11 (2026-11-17)

At the v11 release TALAPKER Plus cost 3,000 KZT / 30 days, with error analysis
and 10 full exams per Almaty day. The persisted `review30` package ID and existing
immutable quantity-zero purchases are retained for compatibility. Fulfilled
250-coin `review7` orders likewise provide the combined benefit for their stacked
seven-day term. Existing active subscribers automatically qualify.

`wallet()` returns `subscriptionExpiresAt`, `subscriptionDay`, `subscriptionUsed`
and `subscriptionRemaining`, while keeping `reviewExpiresAt` and prepaid `credits`
compatible. Starting a full exam under an active subscription does not redeem
welcome, legacy referral, purchased or coin-test credits. At ten daily starts the
client asks the user to wait until midnight; extra package purchases are disabled
while subscribed, and existing prepaid credits are retained after expiration.

`/api/subscription-access` validates the Firebase ID token and reads all owner-only
immutable purchases (paginated) plus fulfilled coin subscriptions through that
user's Firestore permissions. The backend signs the exact expiry and current day;
client-provided expiry/plan values have no effect. No privileged database role was
added. A plan claim alone cannot spend a daily slot: Firestore requires the
`subscriptionDays/{day}` counter, `sub_{day}_{slot}` redemption and session pointer
in a single transaction. Each new start increases usage by exactly one, at most
ten. Same-session retries, lost replies, renewals and multiple devices cannot
reset or duplicate usage. A reserved session can still resume after expiry or
midnight without consuming another slot.

Validation: 123 full-suite tests, 178 Rules allow/deny cases, and a final 25-test UI
run after offer-copy changes. Tests cover 12 concurrent requests yielding exactly
ten starts, cross-day reset, renewal without reset, expiry, lost replies, cached
snapshots, service failures, purchase pagination, signed claims and retained
prepaid balance. Mobile offer/modal checked at 390×844. No real bank transaction,
purchase approval, quota or production-user test was created during validation.


## Learning game and points — v12 (2026-11-20)

The interface now presents a player level, daily missions, Quiz Arena, a spendable
point balance, and an optional progress target for a real stocked prize. Public
wording changes from coins to points; persisted wallet amounts and collection
IDs are unchanged. Levels use lifetime earned points and do not drop on spending.
At the v12 release the combined subscription cost 3,000 KZT per 30 days.

Daily personal five: +5 points once per Almaty day after a verified completion.
Every seventh completed day adds +30 (a single +35 daily event). Existing v11
clients can still write the former +30 marathon event; a v12 visit may claim the
additional daily five from an immutable same-day result. Referral registration
remains +20 once per verified friend; a canonical high-score full exam remains
+10/+20/+30 once per day. These rewards do not multiply with paid daily test slots.

Quiz Arena has ten newly generated numeric reasoning questions, thirty seconds
per question and five minutes total. A verified result of at least six correct
answers awards +5 points once per day. Practice is repeatable and grants no points.
Guest practice uses existing bank questions with shuffled A–D options. A timed
session is persisted locally and elapsed background time never resets its timer.
Old-day sessions are archived so a new day's game remains reachable.

Reward-bearing quiz questions are generated by the backend. Correct answer
labels and a canonical question hash are AES-GCM sealed with a per-user key derived
from the server-only signer secret. The browser receives public questions and an
opaque seal. An exact signed start authorizes one immutable quizStarts/{day}.
Before scoring, quizAnswers/{day} irreversibly commits the first ten answers;
the server reads that record, ignoring request-body answer/score changes. This
prevents repeated grading requests from serving as an adaptive answer oracle.
quizResults/{day}, an optional five-point event, and the wallet update are atomic.
Canonical hashes survive Firestore map-key ordering. No new privileged database
roles were added. Crypto and full-flow fake-API tests include tampering, identity
binding, expired starts, replay, lost replies, concurrent writes and first-answer
preservation. The worker still uses only the caller's Firestore credentials.

Physical prizes remain owner-managed: name, description, emoji, point cost, stock
and active status. None were fabricated or added to production for this release.
A selected target is stored per account on the current device, does not spend
points or reserve stock, and makes no completion-date guarantee. A price change
after the exchange dialog now requires new confirmation. Server rules and
transactions still protect stock, balance, ownership and one-time refunds.
The admin helper explains the illustrative 840-point maximum over sixty completed
days of daily-five/quiz rewards and eight marathon bonuses, excluding referrals
and full-exam awards; it is not a laptop or timing promise.

Validation: 145 Node tests pass; 212 Firebase Rules cases pass, preserving all
previous payments/subscriptions/referrals/shared-test cases. Browser practice quiz
completed on a 390×844 viewport. No real purchases, redemptions, production points,
fake accounts or fake physical prizes were created during validation.

Limits: these are practice games, without proctoring or protection against outside
math solvers/multiple legitimate Telegram accounts. Reward-bearing quiz answer
labels remain server-side, while the older full/practice bank still contains
client answer keys. Previous-day quiz submissions cannot earn a current-day award;
a start can be submitted within six minutes including delivery allowance. Scaling
to 15,000 daily users has not been load-tested and needs a separate quota/cost plan.

## TALAPKER City

Open the city from the world map or profile. The eight buildings open automatically
at 0, 1, 2, 3, 4, 5, 7 and 10 resources. A complete subject collection also
lights up the museum. Cosmetic XP and collection data never authorize a credit,
discount, bank payout or ranking score.

The private city state is derived from growth/progress, the day's first Arena
quiz and studyRewardDays. Existing marathon days count. A day with exam tokens
and a day with a positive Arena score each contribute once when synced on that
Almaty day. Unsent exam and quiz progress cannot be recovered after midnight.
Study totals are updated after verified results and on opening the city.
Bank earnings start after unlocking the bank. Each 20 eligible exam tokens
generate one token. The bank checkpoint and paired event are committed atomically.
A reconnect can retry the payment. Only the two listed starter products qualify
for the city discount. Refunds return the amount actually debited.

Competition is opt-in. A fixed random public ID is bound to the owner through a
private handle. Weekly standings and city visits expose only that ID, the city's
level and weekly score. The top three cities receive decorative cups the next
week. Ties follow Firestore document order. A shared link opens the specified
week's snapshot. A visit never grants the visitor the host's perks.

For a release, verify and deploy the matching Firestore rules before Hosting.
No Worker migration is required. Run the regular Node tests. To exercise the
database rules, use scripts/city-emulator.mjs with Firebase 12.5 and
@firebase/rules-unit-testing 5 on a dedicated local Firestore emulator at
127.0.0.1 port 18274. The test clears only the emulator's demo-talapker project.

### Grant navigator and topic guidance (v93)

The grant catalog covers the app's 12 profile pairs. `grant-data.js` uses the
[ҰТО full-time information sheets](https://testcenter.kz/?page_id=23112)
(Инфолист-2026-каз.zip, full-time folder, 2025 general competition column).
The national group value and university-specific values are different fields.
Do not substitute a group value for a university score, a rural quota score
for a general one, or a missing value for zero. Supplementary 2024 group
values retain the original archive paths. Some older PDFs now redirect.

The [2026–2027 placement table](https://testcenter.kz/?page_id=49763) supplies
program-to-institution associations, not new scores. Entries present only in
historical results are marked separately. University IDs are stable internal
keys, not official codes. Preserve those IDs on catalog refresh. The chosen
pair and university are saved locally per planner owner and profile without
overwriting a student's score target. The comparison is historical and does
not predict admission.

Topic guidance uses actual points lost, including partial credit. It compares
like-for-like attempts, puts topics without subsequent practice first and
routes to the existing topic practice or staged learning path. Run
`node --test miniapp/tests/guidance.test.js miniapp/tests/app.test.js`
from the repository root after updating the snapshot.
