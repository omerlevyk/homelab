# Actual Budget

Actual server (`actual-budget` Deployment, data on `actual-budget-data-pvc`) plus a
Bank Otsar Hahayal importer.

## Bank Otsar Hahayal importer
Actual's built-in Bank Sync providers (GoCardless, SimpleFIN, ...) do not support
Israeli banks, so the CronJob `actual-budget-importer` does it instead:

- Runs daily at 06:00 (`importer.schedule` in `values.yaml`, Asia/Jerusalem).
- `files/run.sh` reads the Actual server version from `/info`, installs
  `@actual-app/api` of exactly that version plus `israeli-bank-scrapers` on
  `actual-budget-importer-cache-pvc` (only when the versions change), then runs
  `files/import.mjs`. The API package must match the server version, so an Actual
  upgrade is picked up on the next run (one longer run for the reinstall).
- `import.mjs` scrapes the last 45 days (never before `importer.startDate`), keeps only
  completed transactions and imports them with `importTransactions` (Actual rules run;
  `imported_id` prevents duplicates). The Actual account (`importer.accountName`) is
  created on the first run with an opening balance = bank balance minus the
  imported transactions.
- Chrome runs with `--no-sandbox` (the pod has no SYS_ADMIN / user namespaces); the pod
  runs as non-root with all capabilities dropped.
- Image: `ghcr.io/puppeteer/puppeteer` (Node + Chrome libs + Hebrew fonts), set in
  `gitops/values/apps-values.yaml`.

### Bootstrap (manual, once)
Create the Secret (namespace `apps`, keys `ACTUAL_PASSWORD`, `BANK_USERNAME`,
`BANK_PASSWORD` - the Otsar Hahayal website login). Do not commit it. Put the values in a local file outside the
repo (three `KEY=value` lines) so they never appear on the command line, then:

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
