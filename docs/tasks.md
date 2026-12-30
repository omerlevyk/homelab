# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

### Service configuration

- [ ] tailscale bypass cloudflare accsess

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

- [ ] Connect the credit cards to the Actual importer. Add the Isracard logins of Omer and
  Nitzan to the `apps/actual-budget-importer` Secret (same local-file + `kubectl apply`
  command as in `gitops/homelab-apps/actual-budget/README.md`, keeping the existing keys):
  `OMER_ISRACARD_ID` / `_CARD6_DIGITS` / `_PASSWORD` and the same three `NITZAN_` keys.
  Then run the importer once by hand.
  Validation: The job log shows "Created account" for each card (e.g. `ישראכרט עומר 1624`),
  the card accounts have purchases, and the bank's January card bills show as transfers
  to those accounts.

### Optional

- [ ] Add live service widgets to Homepage.
  Validation: Widgets display live data from services such as Sonarr, Radarr,
  qBittorrent, Jellyfin and Uptime Kuma. API keys come from a Kubernetes Secret.

## Done

- [x] Add n8n Actual Budget automations to Discord: daily schedule check (fixes a
  schedule amount after 2 payments in a row with another amount, warns on missed
  payments), uncategorized transactions, weekly + monthly reports.
  Uses the `actual-budget-http-api` service (see `gitops/homelab-apps/actual-budget/README.md`).
  Validation: A manual run of each workflow posts to Discord; the schedule check fixes a
  test schedule whose amount differs from its last 2 payments.
