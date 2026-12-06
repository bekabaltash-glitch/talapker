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
