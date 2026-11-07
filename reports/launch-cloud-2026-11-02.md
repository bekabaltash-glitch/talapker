# Launch cloud checks — 2026-11-02

## Result

Fixed verified account, referral, test-credit and manual-checkout reliability defects in `miniapp/cloud.js`. Added paired session-ledger rules in `miniapp/firestore.rules`. No deployment, real payment, purchase approval, paid-credit use or backend/IAM change was performed during this audit.

- `ensureReady()` retries a failed Telegram login through the same cached module and shares concurrent attempts. `ready` remains available for compatibility. Firebase identities must match the cached Telegram claims before `currentUser()` or admin access is exposed.
- First member creation, invite-code registration and referral reward creation use transactions. Concurrent registration attempts cannot overwrite immutable documents. Referral credit remains awarded after registration, as requested.
- `reserveTest(sessionId)` returns the original credit on retries, even when no credits remain or new rewards have arrived. An immutable `testStarts/{sessionId}` pointer and its redemption are committed atomically. A lost network reply remains an error; retrying the same ID recovers the committed start. Existing starts from the previous client recover from their redemption record.
- Payment history is sorted by creation time before retaining the newest 50, with the current checkout always retained. The admin queue fetches active requests without the previous arbitrary 100-document cutoff and displays submitted requests first.
- Telegram verification has a 15-second abort timeout compatible with `AbortController`. Network and authentication failures remain visible to callers.

## Integration and release order

The frontend should call `await module.ensureReady()` when retrying authentication; awaiting the original rejected `module.ready` cannot retry an ES module. Existing `reserveTest(sessionId)` arguments and return values are unchanged. Journal the pending test before reserving its credit and reuse exactly that ID during recovery.

Deploy the new Firestore rules with the new frontend. The client reads `members/{uid}/testStarts/{sessionId}`; the previous rules do not authorize that path. The rules allow the owner with verified Telegram claims to create only an immutable pointer paired with a newly created eligible redemption. Existing authorized legacy redemption behavior is preserved, while a bound session cannot spend a different credit.

## Verification

Local targeted suites: 25 tests passed, zero failures.

```sh
/Users/bekasyl/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node --test miniapp/tests/cloud-launch.test.js miniapp/tests/payment-cloud.test.js telegram-api/worker/auth.test.js
```

The nine new cloud tests cover concurrent registration/referrals; retry after initial login failure; parallel same-session starts; response loss after commit; exhausted legacy-session recovery; different sessions under contention; more than 100 pending admin requests; newest history plus active checkout; and Firebase identity changes. The payment suite covers checkout reuse, cancel/resubmit behavior, duplicate purchase/transfer approval and idempotent approval. The unchanged worker suite covers signed Telegram identity/referral validation.

The versioned in-memory transaction fixture exercises retries and immutable-document conflicts. It does not replace production Firestore rule validation. `miniapp/tests/rules-cases.json` contains 65 rule cases, including 16 new session-pointer/ledger cases. Before deployment, the parent task should run the prepared read-only Firebase Rules simulation:

```sh
/Users/bekasyl/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node /private/tmp/talapker-run-rule-fixture.cjs
```

Require all 65 cases to pass. This runner submits source and mocked cases to the Rules test API; it does not deploy rules or write live app data. Remote rule simulation was not run by this child audit.

## Launch limitations

Manual payment confirmation still requires the owner to verify a real bank transaction and enter a unique bank reference. The audit does not establish automatic bank monitoring or unattended payment confirmation. No real transfer or balance was altered for testing.

An actual two-person Telegram referral and a genuine owner-confirmed payment should receive a launch smoke check. Local fixtures validate the concurrency and idempotency behavior without performing those external actions. Active payment queues and own order reads are currently unpaginated to avoid silently losing actionable requests; pagination is a future scaling task.
