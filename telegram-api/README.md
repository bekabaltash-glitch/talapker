# TALAPKER Telegram sign-in API

Production endpoint: https://talapker-telegram-api.talapker-kz-443c8d.workers.dev/api/telegram
Cloudflare Worker: `talapker-telegram-api` (configuration in `wrangler.jsonc`)
Bot: @talapker_unt_bot (9166719804)

## Previous Sites deployment

Sites project: appgprj_6ae305fdf9c08191b09bb8e0a25219ed

Public API publication and secret storage were approved by the user on 2026-10-29.
No bot token is stored or used. Publication is verified through the Sites
deployment result, independently of this source document.

Deployment `appgdep_6ae30f4045f88191a55244726bd4d06b` succeeded on 2026-10-29
from source commit `4792d7b4f04b5aa945145d2ebea9254fb1af5216`. The production
health check reported ready; an unsigned identity returned HTTP 401. The real
LTLS Telegram Mini App login exchanged a verified identity for a Firebase session
and displayed its initial full-test credit. No signing credential was written to
local files, source control or the public frontend.

POST JSON: `{ "initData": "<Telegram.WebApp.initData>" }`.

The Worker verifies Telegram's production Ed25519 signature, expected bot ID,
24-hour freshness, non-duplicate fields, and a valid non-bot user. It rejects
oversized requests and untrusted browser origins. Data in initDataUnsafe is never
used as proof of identity.

On success it creates a five-minute Firebase custom sign-in token for this project
only. UID is a deterministic SHA-256-derived identifier rather than the raw
Telegram ID. The signed start_param carries referral attribution. The web SDK
exchanges the custom token for a Firebase session; Firestore requires the server
signed Telegram claim before creating profiles, rewards or credit redemptions.

Runtime secrets/configuration:
- FIREBASE_SIGNER_JSON: dedicated Google service-account signing key, secret.
- TELEGRAM_BOT_ID: 9166719804, public configuration.

The signing account should have no Google project IAM roles. Its key is used only
to sign this app's custom authentication tokens and is never committed or returned
by health checks. Store it through Sites secret environment variables, not files.

Tests and package validation:

```sh
bash scripts/build.sh
node --test worker/*.test.js
node scripts/validate-artifact.mjs
```

The build provisions `worker/private-assessment-bank.js` on first use. Keep
that untracked file with the protected deployment inputs. Reuse it when
deploying the same assessment version so students can finish saved attempts.
The generator also accepts optional authored biology questions in the local
`.appdata/private-assessments/biology.json` file.
For a fresh local checkout, run
`python3 ../scripts/question_bank_v3/generate_private_assessments.py` before
using Wrangler directly. The Firebase Hosting bundle contains the public
practice questions and the assessment client only.

Telegram verification specification:
https://core.telegram.org/bots/webapps#validating-data-for-third-party-use

## Support checkout auto-replies

The checkout draft mentions the TALAPKER bot in the support chat. The Worker
accepts only Telegram webhook updates for that structured private message and
checks the sender's account ID against the draft. It answers the guest query
once, without connecting the bot to the support account's other conversations.

- Turn on Guest Mode for `@talapker_unt_bot` in the official BotFather Mini App.
- Configure `TELEGRAM_SUPPORT_WEBHOOK_SECRET` in the Worker and register
  `/api/telegram-support` as the Bot API webhook using that same secret in
  `secret_token`. Include `guest_message` in `allowed_updates`. During
  registration, preserve the bot's existing webhook and update requirements
  if it already has an integration. The support reply does not need the bot token.
- Configure `TELEGRAM_SUPPORT_INVOICES` as a JSON object keyed by package ID
  (such as `review30` or `pro30`) using live Telegram Stars invoice links
  for the correct packages. A missing link yields an acknowledgment without
  a payment button. Receipt verification and entitlements remain separate.


## Telegram study reminders

Set TELEGRAM_BOT_TOKEN as a Worker secret for @talapker_unt_bot. Do not put it
in wrangler.jsonc, the Mini App or source control. The minute cron stays idle
until configured. Keep the separate 19:10 UTC competition schedule enabled.

The learner explicitly opts in from the study plan. Firestore binds the private
chat ID to the authenticated Telegram claim. The scheduler reads at most 32 due
entries per run and advances the Almaty day with a conditional commit before
sending. A conflicting edit cancels that batch. This favors avoiding duplicates
when Telegram does not confirm delivery. A failed delivery is skipped for the day.
Completing a plan while offline takes effect when the client synchronizes.

## Mafia

The Mini App opens Mafia from the world map or the quiz section. Invitations use
`startapp=mafia_XXXXXXXX`. The invitation pre-fills a code. Joining is explicit.

The Worker route `POST /api/mafia` requires the Telegram-backed Firebase
identity already used for assessments. It exchanges the verified identity for
a short-lived, in-memory game session. The SQLite Durable Object binding
`MAFIA` and its first migration are in `wrangler.jsonc`. Use the Worker build
for this feature. The older Sites bundle has no Durable Object storage.
Deploy the Worker before publishing the Mini App when rolling out this change.

The city serializes room membership, daily allowances, votes, and standings
in a single transactional object. The server clock controls the phases. A
request advances any elapsed phases, so no external scheduler is needed.
This first version uses polling and one shared city. Measure concurrency,
storage and request volume before a large public rollout.

Only active Plus and Pro subscribers can create rooms. Each creation requires
fresh identity and subscription checks. Public and private rooms share a limit
of five per account per Almaty day, even after cancellation or a tier change.
Anyone signed in can join without spending a creation. The lobby closes if
its owner leaves or disconnects for a minute. Ownership never transfers.
Participation in a winning team earns 40 XP. The global leaderboard uses
server results. World XP uses the existing companion sync and never grants
spendable prize tokens.

Chat uses predefined phrases and seat numbers. The configured Telegram
payment admin can review reports from the game's Шағымдар tab. Suspending
a player prevents game requests for 24 hours. Expired rooms and resolved
reports do not appear in the lobby or moderation queue. Old room and report
rows are cleaned on login.

Run `node --test worker/mafia.test.js ../miniapp/tests/mafia.test.js` on Node 24.
The storage tests use a disposable in-memory SQLite database.
