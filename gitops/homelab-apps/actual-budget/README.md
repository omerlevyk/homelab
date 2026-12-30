# Actual Budget

Actual server (`actual-budget` Deployment, data on `actual-budget-data-pvc`) plus a
bank and credit card importer.

## Bank and credit card importer
Actual's built-in Bank Sync providers (GoCardless, SimpleFIN, ...) do not support
Israeli banks, so the CronJob `actual-budget-importer` does it instead:

- Runs daily at 06:00 (`importer.schedule` in `values.yaml`, Asia/Jerusalem).
- `files/run.sh` reads the Actual server version from `/info`, installs
  `@actual-app/api` of exactly that version plus `israeli-bank-scrapers` on
  `actual-budget-importer-cache-pvc` (only when the versions change), then runs
  `files/import.mjs`. The API package must match the server version, so an Actual
  upgrade is picked up on the next run (one longer run for the reinstall).
- `import.mjs` reads `importer.sources` (passed as `IMPORTER_CONFIG`): Bank Otsar Hahayal
  plus the Isracard cards of Omer and of Nitzan (other card companies can be added, see
  the comment in `values.yaml`). A source whose Secret keys are missing is skipped, a
  failing source fails the run (exit 1) after the other sources were imported.
- It scrapes the last 45 days (the first run of a source: everything since
  `importer.startDate`, cards since `importer.cardsFrom` minus 75 days), keeps only
  completed transactions and imports them with `importTransactions` (Actual rules run;
  `imported_id` prevents duplicates). Accounts are created on the first run: the bank with
  an opening balance = bank balance minus the imported transactions, each card
  (`<company> <person> <last 4 digits>`) with 0.
- Cards: only purchases charged on/after `importer.cardsFrom` are imported (installments
  one line per month). Each purchase is dated on its bill day (the 15th), note
  `נרכש ב-<date>`, so every month holds exactly one card bill (like the Excel's 15th cut).
  The bank's bill of a card (`1624 - ישראכרט בע"מ`) from `cardsFrom` on
  becomes a transfer to that card's account, so spending is not counted twice. Older
  bills stay an expense in `חיובי כרטיסי אשראי`.
- Chrome runs with `--no-sandbox` (the pod has no SYS_ADMIN / user namespaces); the pod
  runs as non-root with all capabilities dropped.
- Image: `ghcr.io/puppeteer/puppeteer` (Node + Chrome libs + Hebrew fonts), set in
  `gitops/values/apps-values.yaml`.

### Bootstrap (manual, once)
Create the Secret (namespace `apps`). Do not commit it. Keys (`<P>` = `OMER` or `NITZAN`):

| Key | Value |
|-----|-------|
| `ACTUAL_PASSWORD` | Actual server password |
| `BANK_USERNAME`, `BANK_PASSWORD` | Otsar Hahayal website login |
| `<P>_ISRACARD_ID`, `<P>_ISRACARD_CARD6_DIGITS`, `<P>_ISRACARD_PASSWORD` | Isracard login: ID number, first 6 digits of one of the cards, password |

One login returns all of that person's cards at that company (each becomes an account).
Put the values in a local file outside the repo (`KEY=value` lines, including the existing
keys - `apply` replaces the whole Secret) so they never appear on the command line, then:

```powershell
kubectl -n apps create secret generic actual-budget-importer `
  --from-env-file=<path-to-local-file> `
  --dry-run=client -o yaml | kubectl apply -f -
```

Delete the local file afterwards if you do not keep it in a secrets store.

### Run now / check
```powershell
kubectl -n apps create job --from=cronjob/actual-budget-importer actual-budget-importer-manual
kubectl -n apps logs -f job/actual-budget-importer-manual
kubectl -n apps delete job actual-budget-importer-manual
```

If the bank asks for an SMS code or a password change, the run fails with the
scraper error type (e.g. `CHANGE_PASSWORD`); log in once on the bank site and rerun.

## HTTP API for n8n
`actual-budget-http-api` ([jhonderson/actual-http-api](https://github.com/jhonderson/actual-http-api))
wraps the Actual API in REST, so n8n workflows can read and change the budget
(transactions, categories, schedules, `run-query`). Cluster-internal only (no Ingress,
no Cloudflare route): `http://actual-budget-http-api.apps.svc:5007/v1/budgets/<syncId>/...`,
header `x-api-key`. Swagger: `/api-docs/` on the same port.

- Signs in with `ACTUAL_PASSWORD` of the importer Secret; its budget copy is an `emptyDir`.
- The image bundles its own `@actual-app/api`. The server image is `latest`, so after an
  Actual upgrade bump the `http-api` tag in `gitops/values/apps-values.yaml` to the
  matching release if the API starts failing.

n8n workflows using it (credential `Actual HTTP API`, posting to the Discord webhook):

| Workflow | When | Does |
|----------|------|------|
| Actual - תשלומים קבועים | daily 07:30 | Sets a schedule's amount to its last 2 payments when both are equal and differ from it; reports payments 5+ days late (once) |
| Actual - סידור תנועות | daily 07:35 | Every movement gets a payee, a category (not transfers), tags and a schedule: category from the payee's history, else `n8n לא יודע` (tag `#n8n_לא_יודע`, listed in Discord with a suggestion of the local Ollama model); tags from the post rules `category -> append notes`; schedule = the payee's fixed schedule, else the group's catch-all `<group> - כללי` (amount 0, never auto-linked). Creates missing catch-all schedules, payees and the `n8n לא יודע` category |
| Actual - דוח שבועי | Sunday 09:00 | This month so far: income, expenses, savings, next card charge, budget alerts |
| Actual - סיכום חודשי | 2nd of the month 09:00 | Last month vs the month before, top categories, over-budget categories |

### Bootstrap (manual, once)
Secret `actual-budget-http-api`, key `API_KEY` = a random key (n8n keeps the same value
in its `Actual HTTP API` header credential). Generated on the server, never printed:

```bash
kubectl -n apps create secret generic actual-budget-http-api \
  --from-literal=API_KEY="$(openssl rand -hex 32)"
```
