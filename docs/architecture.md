# Homelab Architecture

Date created: 2026-02-28 · Updated: 2026-12-24 · Owner: Omer

A single-node k3s cluster on a home PC. ArgoCD deploys it from Git, Cloudflare
puts it on the internet, and Tailscale is used for admin access. The cluster
has no open inbound ports and runs no home DNS, so if the server goes down the
home network keeps working.

[At a glance](#at-a-glance) · [Big picture](#big-picture) · [Traffic flows](#traffic-flows) ·
[Access model](#access-model) · [Key decisions](#key-decisions) · [Namespaces](#namespaces) ·
[Storage](#storage) · [Observability](#observability) · [Secrets](#secrets) ·
[Failure modes](#failure-modes) · [Roadmap](#roadmap)

---

## At a glance

| Layer | Choice |
| --- | --- |
| Hardware | Dell OptiPlex 7070, bare metal, Ubuntu Server ([hardware.md](hardware.md)) |
| Kubernetes | k3s, single node `homeserver2` |
| GitOps | ArgoCD app-of-apps + two ApplicationSets ([argocd-operating-model.md](argocd-operating-model.md)) |
| Bootstrap IaC | Terraform: namespaces, ArgoCD Helm release, optional Cloudflare tunnel routes |
| Ingress | Traefik (k3s built-in) |
| Internet access | Cloudflare DNS + Tunnel (`cloudflared`), protected by Cloudflare Access |
| Admin access | Tailscale (SSH, Kubernetes API, Vaultwarden) |
| Storage | Local disks: k3s `local-path` on the HDD, plus one shared media volume |
| Observability | Prometheus + Grafana, Uptime Kuma (monitors from Git), Homepage |
| GPU | NVIDIA GTX 1060 for Ollama; `/dev/dri` for Jellyfin and Tdarr transcoding |

---

## Big picture

```mermaid
flowchart LR
    subgraph Internet
        U([Users])
        CF[Cloudflare<br/>DNS + Access]
    end

    subgraph Home["Home network"]
        R[Router<br/>ISP DNS]
        subgraph Node["homeserver2 - k3s"]
            CD[cloudflared<br/>infra]
            T[Traefik<br/>kube-system]
            A[Apps<br/>apps]
            O[Prometheus / Grafana<br/>obs]
            ACD[ArgoCD<br/>infra]
        end
    end

    Admin([Admin laptop]) -->|Tailscale| Node
    U --> CF -->|Tunnel, outbound only| CD --> T --> A & O & ACD
    Git[(GitLab repo<br/>homelab)] -->|pull| ACD -->|sync| A & O
    TF[Terraform] -->|bootstrap| Node
```

- **Git is the source of truth.** ArgoCD pulls `gitops/` from GitLab and keeps
  the cluster in sync (auto-sync, prune, self-heal).
- **Terraform only bootstraps:** it creates the namespaces and ArgoCD. After
  that, ArgoCD manages everything else.
- **Nothing listens on the internet.** `cloudflared` opens an outbound tunnel to
  Cloudflare. The router has no port forwarding.

---

## Traffic flows

| Flow | Path |
| --- | --- |
| Web (apps) | User → Cloudflare DNS → Cloudflare Access login → Tunnel → `cloudflared` → Traefik → Service → Pod |
| Web (public bypass) | Same path, without the Access login (Jellyfin, websites) |
| Admin shell | Laptop → Tailscale → SSH / Kubernetes API |
| Vaultwarden | Tailscale client → Tailscale Serve on the host (HTTPS) → Vaultwarden |
| Home DNS | LAN device → Router → ISP DNS (no homelab component in the path) |
| Deployments | `git push` → GitLab → ArgoCD pulls → cluster |

---

## Access model

| Tier | Hosts | Protection |
| --- | --- | --- |
| Private (default) | Every `*.omerlevy03.com` app: ArgoCD, Grafana, Traefik, Homepage, Home Assistant, media apps, ... | Cloudflare Access app `homelab-private`, policy `allow-omer`: GitHub login only, GitHub 2FA |
| Private, shared | `actual-budget` | Access app `actual-budget`: policies `allow-omer` (GitHub) and `allow-actual-family` (One-time PIN, one allowed email); then the Actual server password |
| Public bypass | `jellyfin`, `www` | Access app `public-bypass` (Bypass, Everyone): TV and mobile clients cannot complete a login |
| Public sites | `omerlevy03.com` (CV), `studionsl.com` | Outside the wildcard, no Access app |
| Tailscale only | Vaultwarden (`*.ts.net`), SSH, Kubernetes API | Not routed through Cloudflare at all |

Admin UIs are never placed on a bypass policy. Live links are in
[services.md](services.md).

---

## Key decisions

| Decision | Why |
| --- | --- |
| **No self-hosted DNS.** AdGuard Home and `*.home.arpa` were removed on 2026-11-28. The router uses ISP DNS; the host resolver is pinned to `1.1.1.1` / `1.0.0.1`. | Home DNS made the whole home network depend on the server and caused repeated outages. |
| **Cloudflare Tunnel only, no port forwarding.** | No inbound attack surface; the home IP is never exposed. DNS (port 53) is never published. |
| **One hostname pattern: `<app>.omerlevy03.com`.** A wildcard tunnel route and a proxied wildcard DNS record send every name to Traefik; each app sets its host in its own Ingress. | Adding an app needs no DNS or tunnel change. Access apps use the *Public hostname* type, and a specific hostname wins over the wildcard. |
| **TLS terminates at Cloudflare.** The tunnel forwards plain HTTP to Traefik inside the cluster. | Simple: no cert-manager or certificates to rotate in the cluster. |
| **Terraform bootstraps, ArgoCD reconciles.** | Terraform only does the one-time setup; ArgoCD then continuously syncs the cluster with Git. |
| **One Helm chart per app, shared values files.** Domain, timezone, namespaces, images and media claim live in `gitops/values/`. | One place to change shared settings; charts stay small. |
| **Bare metal, single node.** | Enough for a homelab; the simplest setup to run. Multi-node is in the [roadmap](#roadmap). |

---

## Namespaces

| Namespace | Contents |
| --- | --- |
| `infra` | ArgoCD (server, repo server, controllers, Dex, Redis), `cloudflared` |
| `apps` | All user apps, the media stack, Uptime Kuma, AutoKuma, shared media storage |
| `obs` | `kube-prometheus-stack`: Prometheus, Grafana, Prometheus Operator, kube-state-metrics, Node Exporter |
| `kube-system` | k3s built-ins (Traefik, ServiceLB, CoreDNS, Metrics Server, local-path provisioner), Traefik dashboard route, NVIDIA device plugin |

Terraform owns `infra`, `apps` and `obs`. The namespace keys used by the charts
are in `global.namespaces` in
[global-values.yaml](../gitops/values/global-values.yaml).

---

## Storage

| Disk | Mount | Used for |
| --- | --- | --- |
| SSD 480 GB | `/` | Ubuntu + k3s |
| HDD 1 TB | `/srv` | All persistent data: k3s `local-path` volumes (`/srv/local-path-provisioner`) and the media library (`/srv/media`) |
| NVMe 256 GB | `/data` | Spare fast storage (downloads, cache, transcode) |

- **App config** is stored on per-app PVCs created by the k3s `local-path`
  provisioner on the HDD.
- **Media** is one shared static PV `media-pv` (`/srv/media`, 100 Gi,
  `Retain`, protected from ArgoCD prune/delete), claimed as `media-pvc`. See
  [media-stack.md](media-stack.md).
- Both ApplicationSets set `preserveResourcesOnDeletion: true`, so removing an
  app from the catalog never deletes its data.

---

## Observability

- **Metrics:** `kube-prometheus-stack` in `obs`. Prometheus keeps 10 days;
  Grafana dashboards are at `grafana.omerlevy03.com`. `cloudflared` is
  scraped through a PodMonitor.
- **Uptime:** Uptime Kuma checks the apps and sends alerts. AutoKuma creates
  its monitors from Git.
- **Dashboard:** Homepage lists every app, using `gethomepage.dev/*`
  annotations on the Ingresses, and shows node CPU, memory and disk.

---

## Secrets

- No secret is ever stored in Git.
- Secrets are created by hand as Kubernetes Secrets (for example
  `infra/cloudflared-token`). The README of each component lists the secrets
  and keys it needs.
- Cloudflare API tokens for Terraform come from environment variables only.

---

## Failure modes

| Failure | Impact | What still works |
| --- | --- | --- |
| Cloudflare outage | All web UIs on `omerlevy03.com` are unreachable | Home network, SSH and Kubernetes API over Tailscale, Vaultwarden on `*.ts.net` |
| Node down | Every app is down (single node) | Home network and internet (no home DNS dependency) |
| `cloudflared` token invalid | Tunnel disconnects, all web UIs are unreachable | Tailscale access; fix the `infra/cloudflared-token` secret and restart the deployment |
| HDD failure | App configs and the media library are lost | OS and k3s on the SSD; restore from backup |

---

## Roadmap

Ideas from the original design that are **not built yet**:

- Separate storage node (TrueNAS) with NFS/iSCSI or a CSI driver, plus
  snapshots and replication.
- Encrypted secrets in Git (SOPS or Sealed Secrets).
- End-to-end TLS: cert-manager with a Cloudflare DNS-01 challenge.
- Loki for logs and Alertmanager for alert routing.
- NetworkPolicies (needs Cilium or Calico) and tighter per-namespace RBAC.
- Single sign-on across apps (Authentik).
- Offsite backup of `/srv`.
- High availability: 3-node k3s with storage on a separate host.

The original design document, including the hypervisor/VM split and AdGuard
Home, is in the git history (`c9646f8`).