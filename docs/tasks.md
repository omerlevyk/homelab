# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

### Service configuration

- [x] Give my wife access to Actual Budget. Actual stays in password mode (shared server
  password, same "My Finances" budget). Cloudflare Access (dashboard, not Terraform):
  1. Zero Trust → Settings → Authentication → Login methods: add **One-time PIN** (if missing).
  2. Access → Applications → Add → Self-hosted: name `actual-budget`, public hostname
     `actual-budget.omerlevy03.com`, login methods GitHub + One-time PIN, session 1 month.
  3. Policies: the existing `allow-omer` policy plus a new Allow policy `allow-actual-family`
     (Include → Emails → her email).
  4. Add the row to the access model table in `docs/architecture.md`.

  The specific hostname wins over the `homelab-private` wildcard, so every other app stays
  Omer-only. Rollback: delete the `actual-budget` Access app (Actual falls back to `homelab-private`).
  Validation: She opens the URL, gets a PIN by email, logs in with the Actual password and
  sees "My Finances"; an incognito login with another email is denied.

- [ ] Connect the credit cards to the Actual importer. After the importer change is pushed
  and synced, add the card logins to the `apps/actual-budget-importer` Secret (same
  local-file + `kubectl apply` command as in `gitops/homelab-apps/actual-budget/README.md`,
  keeping the existing keys): `ISRACARD_ID`, `ISRACARD_CARD6_DIGITS`, `ISRACARD_PASSWORD`,
  `AMEX_ID`, `AMEX_CARD6_DIGITS`, `AMEX_PASSWORD`, `CAL_USERNAME`, `CAL_PASSWORD`.
  If the two Isracard cards (1624, 0182) belong to different people, add a second
  `isracard` source with `ISRACARD2_*` keys. Then run the importer once by hand.
  Validation: The job log shows "Created account" for each card, the accounts
  ישראכרט 1624 / 0182, אמריקן אקספרס 3203 and כאל 4760 have purchases, and the bank's
  January card bills show as transfers to those accounts.

### Optional

- [ ] Add an n8n weekly Actual Budget spending summary to Discord.
  Validation: A manual run posts spending by category. Depends on the Actual Budget
  setup and an Actual HTTP API sidecar.

- [ ] Add live service widgets to Homepage.
  Validation: Widgets display live data from services such as Sonarr, Radarr,
  qBittorrent, Jellyfin and Uptime Kuma. API keys come from a Kubernetes Secret.

## Done
