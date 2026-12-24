# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

### Service configuration

- [ ] Finish configuring [Actual Budget](https://actual-budget.omerlevy03.com). Set up the budget, accounts and categories.
  Validation: Reopen the budget in a second session and verify that the accounts and categories have synced.

### Optional

- [ ] Add an n8n weekly Actual Budget spending summary to Discord.
  Validation: A manual run posts spending by category. Depends on the Actual Budget
  setup and an Actual HTTP API sidecar.

- [ ] Add live service widgets to Homepage.
  Validation: Widgets display live data from services such as Sonarr, Radarr,
  qBittorrent, Jellyfin and Uptime Kuma. API keys come from a Kubernetes Secret.

## Done
