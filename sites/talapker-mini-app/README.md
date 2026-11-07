# TALAPKER Telegram Mini App demo

Static distribution copied from the existing build/web on 2026-10-28.
The Dart application was not rebuilt: Flutter is unavailable in this environment.
Local-only attempts; no Telegram identity or cloud sync is claimed.
Question content remains draft practice material awaiting editorial review.

## Telegram setup
Create a bot with @BotFather /newbot. Configure its Main Mini App URL and
menu button to the deployed HTTPS URL. Keep the bot token out of this repository.
Telegram SDK initializes the expanded viewport and closing confirmation.

## Rebuild
Build the original Flutter app with flutter build web --release, then copy the
new output into dist and retain telegram-init.js and its script tags.

## Firebase Hosting

Firebase project: `talapker-mini-20261028`.
Deploy from the repository root with:

```sh
firebase deploy --only hosting --project talapker-mini-20261028
```

The root `firebase.json` serves this folder's `dist/`. The current release uses
10 text chunks reassembled by `main.dart.loader.js` with a SHA-256 check. The
original `main.dart.js` is retained locally and excluded from Hosting. CanvasKit
loads from Google's official CDN at the exact engine revision in the bundle.
Regenerate the chunks and hash after replacing the original Dart bundle.

Published demo: https://talapker-mini-20261028.web.app
