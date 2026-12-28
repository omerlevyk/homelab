# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

### Service configuration

- [ ] Finish configuring [Actual Budget](https://actual-budget.omerlevy03.com). Set up the budget, accounts and categories.
  Validation: Reopen the budget in a second session and verify that the accounts and categories have synced.

- [X] Enable the Otsar Hahayal bank import for Actual Budget (CronJob `actual-budget-importer`,
  see `gitops/homelab-apps/actual-budget/README.md`). On the homeserver, create the Secret
  (values are typed at hidden prompts, never on the command line), then push the chart change:

  ```bash
  export KUBECONFIG=$HOME/.kube/config
  read -rs -p "Actual server password: " A; echo
  read -r  -p "Otsar Hahayal username: " U
  read -rs -p "Otsar Hahayal password: " P; echo
  kubectl -n apps create secret generic actual-budget-importer \
    --from-env-file=<(printf 'ACTUAL_PASSWORD=%s\nBANK_USERNAME=%s\nBANK_PASSWORD=%s\n' "$A" "$U" "$P") \
    --dry-run=client -o yaml | kubectl apply -f -
  unset A U P
  kubectl -n apps describe secret actual-budget-importer
  ```

  Validation: A manual run (`kubectl -n apps create job --from=cronjob/actual-budget-importer actual-budget-importer-manual`)
  logs `added` transactions and the account "אוצר החייל" appears in Actual.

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

### Optional

- [ ] Add an n8n weekly Actual Budget spending summary to Discord.
  Validation: A manual run posts spending by category. Depends on the Actual Budget
  setup and an Actual HTTP API sidecar.

- [ ] Add live service widgets to Homepage.
  Validation: Widgets display live data from services such as Sonarr, Radarr,
  qBittorrent, Jellyfin and Uptime Kuma. API keys come from a Kubernetes Secret.

## Done


whoami
export KUBECONFIG=$HOME/.kube/config
ls -l "$KUBECONFIG"
kubectl get nodes

read -rs -p "Actual server password: " A; echo
read -r  -p "Otsar Hahayal username: " U
read -rs -p "Otsar Hahayal password: " P; echo
kubectl -n apps create secret generic actual-budget-importer \
  --from-env-file=<(printf 'ACTUAL_PASSWORD=%s\nBANK_USERNAME=%s\nBANK_PASSWORD=%s\n' "$A" "$U" "$P") \
  --dry-run=client -o yaml | kubectl apply -f -
unset A U P

kubectl -n apps delete job actual-budget-importer-manual --ignore-not-found
kubectl -n apps create job --from=cronjob/actual-budget-importer actual-budget-importer-manual
kubectl -n apps logs -f job/actual-budget-importer-manual


kubectl -n apps delete job actual-budget-importer-manual
kubectl -n apps create job --from=cronjob/actual-budget-importer actual-budget-importer-manual
kubectl -n apps logs -f job/actual-budget-importer-manual