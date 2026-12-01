# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

- [x] Purge unused apps: `Karakeep`, `Syncthing`, `Gotify`, `iGotify`, `Emby`, `Anytype`.
  No backup needed. Revoke the Karakeep OpenAI key (it is in git history).
  Done 2026-11-28: repo purged (`c7a8c2b`), Argo CD removed Karakeep, `igotify-local-instance` deleted by hand.
  Still open: none (Karakeep OpenAI key revoked 2026-12-01).
  Validation: no manifests, catalog entries (`appset.yaml`, `app-deployments.yaml`, `apps-values.yaml`) or
  Homepage cards remain; their Argo CD apps, PVCs and PVs are gone; `grep -rn home.arpa gitops/` has no hits.

- [x] Set up `Uptime Kuma`.
  Validation: the app is listed in `gitops/clusters/prod/infra-appset.yaml`, every running app has a monitor.

- [x] Add MFA to Cloudflare Access (`homelab-private`).
  Done 2026-11-29: GitHub login (account 2FA) is the only login method; `allow-omer` requires Login Methods = GitHub.
  Validation: logging in to a private `*.omerlevy03.com` host needs a second factor (for example GitHub or
  Google login with 2FA), and the `public-bypass` hosts still open directly.

- [x] Set up obs (Prometheus and Grafana).
  Done 2026-11-29: `ServerSideApply=true` fixed the CRD sync error; cloudflared metrics added (`0920b59`).
  Validation: Argo CD `kube-prometheus-stack` is Synced/Healthy; all Prometheus targets are UP (`up == 0`
  returns nothing), including `podMonitor/infra/cloudflared/0`; the Grafana Prometheus data source test
  passes; the Cluster, Node Exporter and cloudflared dashboards show data; Grafana settings survive a pod restart.

- [x] Organize the files in the repo.
  Done 2026-12-01: one layout (`gitops/homelab-apps/<app>/`, `gitops/homelab-infra/<name>/`, ApplicationSets
  `homelab-apps` / `homelab-infra`), `app-deployments` and the `app-networking` chart removed, merged into
  `main` (`7082885`); see `gitops/README.md`. Stale doc links removed; `docs/README.md` indexes every doc.
  Root app back on `main`, Phase 12 cleanup done. Branch `new-layout` deleted 2026-12-01.
  Validation: one clear layout for app manifests (`gitops/apps` vs `gitops/app-deployments` vs the
  `app-networking` chart), stale docs are archived or removed, and `docs/README.md` indexes every doc.

- [ ] Setup Notification server: ( in `Uptime Kuma` and `Overseerr` and other obs).
  Validation: a new request and an approval each send a Telegram message; the bot token is stored only in
  Overseerr settings, not in git.

- [ ] Set up `Tdarr`.
  Validation: the media libraries are added, transcode plugins are configured, and one test file is
  transcoded and replaced successfully.

---


## Notes

- Gotify is being purged, so Telegram is the alert channel for Uptime Kuma and Overseerr.
- Pending from the AdGuard removal: drop the `dns` namespace from the Terraform state at the next
  `terraform plan` (`terraform apply -refresh-only -var-file=env/prod/terraform.tfvars`).
