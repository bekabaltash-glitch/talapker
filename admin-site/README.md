# TALAPKER әкімшілік сайты

Run these commands from the repository root with Node.js 22 or newer.

1. Run `node admin-site/create-accounts.mjs` once. It creates the two accounts, bekasyl and admin2. Account hashes and the owner’s password handoff file are in the git-ignored `.appdata/admin-access/` directory, outside the served files. An existing directory is preserved.
2. Run `node admin-site/build.mjs`.
3. Run `node admin-site/server.mjs` and open http://127.0.0.1:8796/. Serve requests through this Node server, including static assets. A standalone static file host cannot authenticate these accounts.

Sessions use HTTP-only cookies, expire after four hours and end on logout or server restart. Without Firebase signing configuration, the panel uses clearly labeled sample data. Changes to sample data reset on reload.

For live use, run the server behind an HTTPS reverse proxy on a dedicated origin. Preserve the external Host header, set ADMIN_PUBLIC_ORIGIN to the exact HTTPS origin, and set PORT to the internal loopback port. Provision the password hashes privately on this server. Set FIREBASE_SIGNER_JSON via the server's secret manager for the TALAPKER Firebase project and deploy the updated miniapp/firestore.rules. The two accounts receive distinct admin UIDs. Firestore checks both the UID and the signed, time-limited console_admin grant. Keep the signer and account files outside the web root.

## Firebase Hosting

The separate Firebase build uses the project's existing password provider. Run `node admin-site/build.mjs --hosted` and deploy only Hosting with this directory's `firebase.json` to the dedicated `talapker-admin-20261028` site. Deploy the console-related Firestore rule changes to the same Firebase project. The browser uses Firebase session persistence and clears the session on logout. Admin operations require one of the two fixed UIDs and the `console_admin` custom claim. Password sessions stop authorizing Firestore requests four hours after sign-in.

Provision passwords through Firebase's admin account API. The site maps each username to its configured internal email alias. Keep plaintext passwords and local password hashes out of the deploy directory.
