# Plan: Remove AdGuard and `*.home.arpa`, move apps to `omerlevy03.com`

Date: 2026-11-26
Owner: Omer
Status: Done 2026-11-28 (Phases 0-6). Pending: Terraform state cleanup for `dns` (see Phase 5)

## Goal

- Stop running home DNS. Remove AdGuard Home and every `*.home.arpa` hostname.
- Serve every web UI on `*.omerlevy03.com` through the existing Cloudflare Tunnel.
- Protect private UIs with Cloudflare Access (SSO). Keep native-client apps on Tailscale.
- No open inbound ports, no port forwarding, DNS port 53 never exposed.

## Target access model

| Access | Hostnames | Protection |
|---|---|---|
| Public | `omerlevy03.com`, `www`, `jellyfin` | None (Jellyfin has its own login) |
| Private (SSO) | everything else on `*.omerlevy03.com`, including `homepage` | Cloudflare Access, email OTP |
| Tailscale only | Vaultwarden, Home Assistant | Tailnet + `*.ts.net` HTTPS (Tailscale Serve) |
| Own domain | `studionsl.com` (landingpage) | Unchanged, separate zone |
| Out of scope | Gotify, iGotify | To be purged later |

Why apps stay on Tailscale: the Vaultwarden mobile app and browser extension and the Home Assistant
companion app can't get past the Cloudflare Access login page.

## Decisions

- [x] D1: Homepage is **behind Access** (changed 2026-11-27, was public). Its bypass app was removed.
- [x] D2: Tailscale-only: **Vaultwarden**. Home Assistant moved behind Access on `home-assistant.omerlevy03.com`
  (changed 2026-11-28; the HA mobile app cannot pass the Access login). Gotify/iGotify get purged later (separate task).
- [x] D3: Access login method: **email one-time PIN**. GitHub may be added later; that needs only a new
  identity provider plus ticking it on the app, with no policy change.
- [x] D4: Router DNS reset to the **router's default (ISP)** servers. AdGuard is removed.
- [x] D5: landingpage stays on **`studionsl.com`**. Its `*.home.arpa` preview hosts are just dropped, with no `omerlevy03.com` replacement.

---

## Phase 0 - Prepare and back up (DONE 2026-11-27)

1. Create a working branch in the homelab repo: `git switch -c remove-adguard-home-arpa`.
2. Back up the AdGuard config. It is the only rollback source once the PVC is gone:
   ```bash
   POD=$(kubectl -n dns get pod -l app=adguard -o jsonpath='{.items[0].metadata.name}')
   kubectl -n dns cp "$POD":/opt/adguardhome/conf/AdGuardHome.yaml ./adguard-backup-AdGuardHome.yaml
   ```
   Keep the backup outside the repo. It contains rewrites and settings.
3. Note the current settings, for rollback:
   - router DHCP DNS servers
   - Tailscale admin console > DNS: global nameservers and any split DNS for `home.arpa`
4. Confirm the host resolver on `homeserver` no longer points at AdGuard. It should be `1.1.1.1` / `1.0.0.1`,
   per the 2026-06-17 recovery. Make it persistent across reboots (open TODO from `jobs.md`).
   Done with a netplan override `/etc/netplan/60-dns.yaml` (`use-dns: false`, `1.1.1.1` / `1.0.0.1`).
   Quick check:
   ```bash
   resolvectl status
   cat /etc/resolv.conf
   ```

Validation: backup file exists and is readable; host `resolvectl` shows no AdGuard IP.

---

## Phase 1 - Cloudflare Access (DONE 2026-11-27; do this BEFORE adding any new tunnel route)

If you add the wildcard route before Access exists, admin UIs become public.

The app type must be Self-hosted > **Public DNS**. Private destinations apply only to WARP clients and do not
protect public hostnames. A reusable policy on its own protects nothing; it must be attached to an app.

1. Cloudflare Zero Trust > Settings > Authentication: enable One-time PIN (and Google if you chose it in D3).
2. Access > Applications > Add > Self-hosted:
   - Name: `homelab-private`
   - Domain: `*.omerlevy03.com`
   - Policy: Allow, Include > Emails > your email
   - Session duration: e.g. 24h
3. Add one more Self-hosted application per public host, each with a Bypass policy (Include > Everyone).
   A more specific hostname wins over the wildcard:
   - `www.omerlevy03.com`, `jellyfin.omerlevy03.com`
   - Done as one app `public-bypass` (Public hostname type, both hostnames, Bypass + Everyone).
     Verified 2026-11-28: www/jellyfin open, all other hosts show the `homelab-private` login.
   - The apex `omerlevy03.com` is not matched by `*.omerlevy03.com`, so it needs no bypass app.
   - `studionsl.com` is a different zone and is not affected.

Validation:
```bash
curl -sI https://argocd.omerlevy03.com   | grep -i location   # -> *.cloudflareaccess.com
curl -sI https://jellyfin.omerlevy03.com | grep -i location   # -> Jellyfin web, not Access
curl -sI https://omerlevy03.com                               # -> 200
```

Rollback: delete the Access applications. Nothing in the cluster changes.

---

## Phase 2 - Tunnel route and DNS (DONE 2026-11-27)

1. Zero Trust > Networks > Tunnels > the homelab tunnel > Public hostnames:
   - Add `*.omerlevy03.com` -> `http://traefik.kube-system.svc.cluster.local:80`
   - Keep the existing specific routes or remove them. Every host goes to Traefik either way.
2. Cloudflare DNS for the `omerlevy03.com` zone: add a proxied `CNAME *` -> `<tunnel-id>.cfargotunnel.com`.
   Existing specific records keep working.
3. Optional (IaC): manage the same route with `terraform/modules/cloudflare-tunnel-routes` by adding `"*"`
   to `cloudflare_public_hostnames`. The module sorts keys and `*` sorts first, so the wildcard becomes the
   first rule. That is fine only while every route targets Traefik.

Validation: `nslookup grafana.omerlevy03.com 1.1.1.1` resolves to Cloudflare. Opening it in a browser shows the
Access login page.

Rollback: remove the wildcard route and the wildcard CNAME.

---

## Phase 3 - Repo: add `omerlevy03.com` hosts (keep `home.arpa` for now) (DONE 2026-11-27, ad428ae)

Add the new hosts next to the old ones, so both work during the switch. Make a single commit and sync each
child app in Argo CD.

| File | Change |
|---|---|
| `gitops/charts/app-networking/templates/ingress.yaml` | Always render `<name>.omerlevy03.com`. Homepage `href` -> `https://<name>.omerlevy03.com` for all apps |
| `gitops/apps/homepage/ingress.yaml` | already has `homepage.omerlevy03.com`. No change in this phase |
| `gitops/apps/homepage/deploy.yaml` | `HOMEPAGE_ALLOWED_HOSTS` keeps both for now |
| `gitops/apps/homepage/config/services.yaml` | Traefik link -> `https://traefik.omerlevy03.com/dashboard/` |
| `gitops/apps/syncthing/ingress.yaml` | add `syncthing.omerlevy03.com`, update `gethomepage.dev/href` |
| `gitops/apps/uptime-kuma/ingress.yaml` | add `uptime-kuma.omerlevy03.com`, update `href` |
| `gitops/apps/landingpage/ingress.yaml` | no change (stays on `studionsl.com`, D5) |
| `gitops/infra/argocd/ingress.yaml` | `argocd.omerlevy03.com` exists. Update `href` |
| `gitops/kube-system/traefik-dashboard/ingressroute.yaml` | `traefik.omerlevy03.com` exists. Update `href` |
| `gitops/obs/kube-prometheus-stack/application.yaml` | add `grafana.omerlevy03.com`, `prometheus.omerlevy03.com`. Update `href`s |
| `gitops/app-deployments/karakeep.yaml` | `NEXTAUTH_URL` -> `https://karakeep.omerlevy03.com` |
| `terraform/modules/helm-argocd/main.tf` | Argo CD `url` -> `https://argocd.omerlevy03.com` (needs `terraform plan`/`apply`) |

Tailscale-only apps (D2) get no `omerlevy03.com` host:
- Vaultwarden: keep the existing `*.ts.net` host. No change.
- Home Assistant: runs on the `app-networking` chart. Exclude it
  from the new `omerlevy03.com` rule, for example with a per-app `public: false` / `tailscaleOnly: true` flag in
  `gitops/values/apps-values.yaml`. Then expose them with Tailscale Serve on separate HTTPS ports, for example:
  ```bash
  sudo tailscale serve --bg --https=8443 http://127.0.0.1:<ha-nodeport-or-port>
  ```
  Verify the Home Assistant `http.trusted_proxies` setting allows the proxy.

Render checks before pushing:
```bash
kubectl kustomize gitops/apps/homepage
kubectl kustomize gitops/apps/syncthing
helm template gitops/charts/app-networking -f gitops/values/apps-values.yaml | grep -E 'host:|href'
cd terraform; terraform fmt -check; terraform validate
```

Validation: every private UI loads on `https://<app>.omerlevy03.com` after the Access login, from mobile data
with no Tailscale connected. Each Tailscale-only app loads on its `*.ts.net` URL.

Rollback: revert the commit. The `home.arpa` hosts still exist, so nothing breaks.

---

## Phase 4 - Switch clients off AdGuard

High-risk step: it changes DNS for the whole home network. Do it at a quiet time.

1. DONE 2026-11-27: router DHCP DNS reset to the router's default (ISP) servers.
2. DONE 2026-11-27: Tailscale admin > DNS: global nameservers removed, "Override DNS servers" disabled.
   Keep MagicDNS on, because `*.ts.net` needs it.
3. Renew client leases: reconnect Wi-Fi, or reboot the TV/phones.
4. Watch the AdGuard query log for about 24h. It should drop to zero clients.

Validation:
- `nslookup google.com` on a LAN client shows the new DNS server.
- All apps work on `omerlevy03.com` / `ts.net` from LAN, from Tailscale and from mobile data.
- The AdGuard query log shows no LAN clients.

Rollback: set the router and Tailscale DNS back to the values noted in Phase 0. AdGuard is still running.

---

## Phase 5 - Repo: remove `home.arpa` and AdGuard

Start this only after Phase 4 has been stable for at least a day.

| File | Change |
|---|---|
| `gitops/charts/app-networking/templates/ingress.yaml` | remove the `home.arpa` rule and the `external` if/else for `href` |
| `gitops/values/apps-values.yaml` | drop the now-unused `external` flag only if nothing else reads it |
| `gitops/apps/homepage/ingress.yaml` | remove the `homepage.home.arpa` rule |
| `gitops/apps/homepage/deploy.yaml` | `HOMEPAGE_ALLOWED_HOSTS: "homepage.omerlevy03.com"` |
| `gitops/apps/homepage/config/services.yaml` | remove the AdGuard card |
| `gitops/apps/igotify/ingress.yaml`, `middleware-root-redirect.yaml` | out of scope: Gotify/iGotify get purged in a separate task |
| `gitops/apps/syncthing/ingress.yaml` | remove `syncthing.home.arpa` |
| `gitops/apps/uptime-kuma/ingress.yaml` | remove `uptime-kuma.home.arpa` |
| `gitops/apps/vaultwarden/ingress.yaml` | remove `vaultwarden.home.arpa`. Keep the `ts.net` host |
| `gitops/apps/landingpage/ingress.yaml` | remove the `home.arpa` hosts |
| `gitops/infra/argocd/ingress.yaml` | remove `argocd.home.arpa` |
| `gitops/kube-system/traefik-dashboard/ingressroute.yaml` | match only `traefik.omerlevy03.com` |
| `gitops/obs/kube-prometheus-stack/application.yaml` | remove the `grafana.home.arpa` and `prometheus.home.arpa` hosts |
| `gitops/clusters/prod/appset.yaml` | remove the `adguard` element |
| `gitops/dns/adguard/` | delete the folder |

Before syncing `homelab-root`, check what deleting the `adguard` Application will do:
```bash
kubectl -n infra get application adguard -o jsonpath='{.metadata.finalizers}'
```
- With `resources-finalizer.argocd.argoproj.io`: the Deployment, Services, Ingress and **PVC** are deleted.
- Without it: the resources stay behind and must be cleaned up by hand:
  ```bash
  kubectl -n dns get all,ingress,pvc
  kubectl -n dns delete deploy/adguard svc/adguard svc/adguard-web ingress/adguard pvc/adguard-pvc
  ```

Sync order: `homelab-root` (catalog change), then each changed child app.

Optional follow-up: remove the now-empty `dns` namespace from `terraform/main.tf` (`local.namespaces`) and from
`gitops/clusters/prod/namespaces.yaml` if it is listed there. This needs `terraform plan`/`apply`; review it
first.

Done 2026-11-28: `dns` removed from both files and the namespace deleted by hand. Deferred: Terraform state
still lists `dns`. The next `terraform plan` should show only that namespace as gone; clean it with
`terraform apply -refresh-only -var-file=env/prod/terraform.tfvars` before any other apply.

Validation:
```bash
grep -rn "home.arpa\|adguard" gitops/ terraform/ --include=*.yaml --include=*.tf   # no hits
kubectl -n dns get all,pvc                                                         # empty
kubectl get ingress -A -o jsonpath='{range .items[*]}{.spec.rules[*].host}{"\n"}{end}' | grep home.arpa   # no hits
```
Argo CD: every child app is Synced/Healthy and `adguard` is gone.

Rollback: revert the commit and restore `AdGuardHome.yaml` from the Phase 0 backup into a fresh PVC. Then
repeat the Phase 4 rollback.

---

## Phase 6 - Docs cleanup (DONE 2026-11-28)

- `docs/architecture.md`: replace the AdGuard sections (3.1, 3.3, 4.3) and the `dns` namespace with the new
  access model.
- `docs/jobs.md`: add a change log entry. Mark "Make app access private-by-default" done once Access is
  verified.
- `gitops/apps/syncthing/README.md`, `gitops/apps/vaultwarden/README.md`,
  `gitops/obs/kube-prometheus-stack/README.md`: remove the "create an AdGuard rewrite" steps and update the
  URLs.
- Optional: the CV text in `gitops/apps/cv/index.html` mentions AdGuard and `home.arpa`. Update it if wanted.

---

## Risks

| Risk | Mitigation |
|---|---|
| Admin UIs exposed publicly | Phase 1 (Access) happens before Phase 2 (wildcard route). Verify with `curl` |
| Home network loses DNS | Router switch (Phase 4) happens before AdGuard removal (Phase 5). Phase 0 backup exists |
| Native app clients blocked by Access | Those apps stay on Tailscale (D2) |
| Lost AdGuard config | Phase 0 backup. The PVC is deleted on prune |
| Argo CD CLI behind Access | Use `kubectl port-forward` or Tailscale for CLI access |
| Cloudflare outage | All web UIs except the `ts.net` apps go down. Admin access via SSH over Tailscale still works |

---
Related: [architecture](architecture.md), [argocd-operating-model](argocd-operating-model.md), [jobs](jobs.md)
