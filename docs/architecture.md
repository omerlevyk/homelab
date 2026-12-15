# HomeLab Design: Cloudflare Domain + Zero Trust Access (IaC: Terraform + Helm on k3s)

Date: 2026-02-28  
Updated: 2026-11-28 (AdGuard Home and `*.home.arpa` removed; the removal plan is in the git history, `c9646f8`)  
Goal: A HomeLab system with separate compute and storage roles: Ubuntu VM for k3s workloads and a dedicated TrueNAS VM for storage, with secure external access through Cloudflare Tunnel and private app access through Cloudflare Access and Tailscale, fully managed as IaC (Terraform + Helm).

---

## 1) Goals and Requirements

### Goals
- **Private app UIs by default**: every app on `*.omerlevy03.com` sits behind a Cloudflare Access login.
- **No open inbound internet ports** (Zero Trust).
- **Access to public services** (Nextcloud/Immich, etc.) through Cloudflare Tunnel.
- **Internal admin access** through Tailscale.
- **GitOps** (ArgoCD) for workload management.
- **Full IaC**: Terraform creates and manages Helm releases + resources (including Cloudflare if needed).

### Non-Functional Requirements
- **No self-hosted home DNS**: the router uses its default (ISP) DNS, so a cluster outage never takes the home network down.
- Application persistence (PVC + ZFS snapshots).
- Security separation: Public / Internal / Admin.

---

## 2) High-Level Architecture Diagram

```text
Internet
  |
Cloudflare (DNS + Zero Trust)
  |
Cloudflare Tunnel (cloudflared)
  |
Hypervisor Host
  |-- VM 1: Ubuntu + k3s (compute)
  |     |-- Tailscale (Admin VPN)
  |     |-- Core
  |     |    - Traefik (Ingress)
  |     |    - cert-manager (optional, based on TLS strategy)
  |     |    - ArgoCD (GitOps)
  |     |    - Secrets: SOPS/Sealed-Secrets
  |     |
  |     |-- Apps
  |     |    - Nextcloud, Immich, Vaultwarden, MinIO (optional)
  |     |    - Jellyfin, Sonarr, Radarr, Navidrome
  |     |
  |     +-- Observability
  |          - Prometheus, Grafana, Loki (optional), Alertmanager (optional)
  |          - Uptime Kuma
  |
  +-- VM 2: TrueNAS (storage)
        - NFS/iSCSI datasets for k3s PVCs
        - Snapshots and replication/backup
```

---

## 3) Architectural Decisions (Key Decisions)

### 3.1 Home DNS: None (AdGuard Home removed 2026-11-28)
- The cluster does not run DNS. Self-hosted DNS made the whole home network depend on the server and caused
  repeated outages.
- Router: default (ISP) DNS for DHCP clients. Server host resolver: pinned to `1.1.1.1` / `1.0.0.1`.
- No `*.home.arpa` names. All apps use public names on `omerlevy03.com`.

### 3.2 Access Separation
- Public (internet): only through Cloudflare Tunnel for HTTP/HTTPS.
- Private web UIs: `*.omerlevy03.com` behind Cloudflare Access (app `homelab-private`, policy `allow-omer`,
  GitHub login only, with GitHub 2FA as the second factor; the policy requires Login Methods = GitHub). This includes ArgoCD, Grafana, Traefik, Homepage, Home Assistant and the media apps.
- Public exceptions: app `public-bypass` (Bypass + Everyone) for `www`, `jellyfin` and `ntfy`, because
  TV/mobile clients cannot complete the Access login. ntfy is deny-all with per-app tokens. `omerlevy03.com` (CV) and `studionsl.com` are outside the wildcard.
- Tailscale only: Vaultwarden (`*.ts.net` via Tailscale Serve), SSH and the k8s API.

### 3.3 App Hostnames
- Every app is `<app>.omerlevy03.com`. A wildcard tunnel route and a proxied wildcard DNS record send all
  names to Traefik.
- Each app sets its host in its own `ingress.yaml` under `gitops/homelab-apps/<app>/`.
- Cloudflare Access apps must use the **Public hostname** destination type. A more specific hostname wins over
  the wildcard.

### 3.4 TLS Strategy (Important Decision)
If all public traffic goes through Cloudflare Tunnel, TLS often terminates at Cloudflare.

You can choose:
- `TLS terminated at Cloudflare` (simpler).
- `End-to-end TLS` (Cloudflare to origin with cert-manager) (more advanced).

### 3.5 TrueNAS Placement (Recommended)
- Run TrueNAS in a **separate VM** from the k3s VM.
- Keep roles split:
  - VM 1: compute/control plane (`k3s`, ingress, apps).
  - VM 2: storage (`TrueNAS`, datasets, snapshots, replication).
- Reason: better isolation for upgrades, incidents, and security boundaries.

---

## 4) Traffic Flows

### 4.1 Public Access to Services
`User on Internet -> Cloudflare DNS -> Cloudflare Tunnel -> Traefik Ingress -> Service/Pod`

Rule: no direct server exposure and no port forwarding.

### 4.2 Admin Access
`Admin browser -> Cloudflare Access login -> Cloudflare Tunnel -> Traefik -> ArgoCD / Grafana / Traefik`  
`Admin shell -> Tailscale -> SSH / k8s API`

Rule: admin UIs are never on a bypass policy.

### 4.3 Home Network DNS
`LAN device -> Router -> ISP DNS`

No homelab component is in this path.

---

## 5) Namespaces and Boundaries

Recommended namespace structure:

- `infra`
  - ArgoCD, cert-manager, traefik, sealed-secrets/sops, metalLB, cloudflared
- `apps`
  - nextcloud, immich, vaultwarden, minio, jellyfin, *arr stack, navidrome
- `obs`
  - prometheus, grafana, loki, alertmanager, uptime-kuma

Benefits:
- Permission separation.
- Network policy separation (future).
- Better IaC organization.

---

## 6) Storage Design (TrueNAS + PVC)

### 6.1 Current State
- Recommended baseline: dedicated TrueNAS VM exports storage to k3s.
- Use per-app datasets/volumes on TrueNAS.
- k3s consumes storage via:
  - NFS dynamic provisioning, or
  - iSCSI/CSI path (based on your preferred controller).

### 6.2 Recommended Future Upgrade
Move from simple shared exports to a CSI-backed model with stronger volume lifecycle control.

Benefits:
- Better isolation.
- More natural snapshot/clone/restore logic.
- Cleaner ownership between compute and storage.

---

## 7) Security Model

### Principles
- Do not expose DNS (port `53`) to the internet.
- Cloudflare Tunnel only for HTTP/HTTPS.
- Admin access only through Tailscale.
- Secrets are never stored as plaintext in Git.

### Secrets
Choose one:

- `SOPS` (recommended for clean GitOps).
  - Encrypt `secrets.yaml` with `age/PGP`.
- `Sealed Secrets`.
  - Commit sealed secrets and decrypt in-cluster.

### Recommended Basic Hardening
- NetworkPolicies (when moving to Cilium/Calico).
- Namespace-scoped RBAC.
- Avoid privileged pods where possible.

---

## 8) Observability (Minimal -> Full)

### Recommended Minimum (Start Here)
- Prometheus
- Grafana
- Uptime Kuma

### Later Expansion
- Loki (logs)
- Alertmanager (alerts)

---

## 9) IaC: Terraform + Helm + GitOps

### 9.1 Operating Model
- Terraform:
  - Installs infra components (namespaces, Helm releases).
  - Can manage Cloudflare DNS records (optional).
- ArgoCD:
  - Manages apps and configs from a Git repo.

You can also let ArgoCD manage everything (including infra charts), but this split is often convenient:
- `Terraform = bootstrap`
- `ArgoCD = continuous sync`

---

## 10) Recommended Repository Structure

Repo 1: `infra-terraform`

```text
infra-terraform/
  providers.tf
  versions.tf
  variables.tf
  main.tf

  environments/
    prod/
      terraform.tfvars

  modules/
    k8s-ns/
    helm-metallb/
    helm-cloudflared/
    helm-argocd/
    helm-traefik/
    helm-observability/
```

Repo 2: `homelab-gitops`

```text
homelab-gitops/
  apps/
    nextcloud/
    immich/
    vaultwarden/
    jellyfin/
    ...
  infra/
    obs/
      grafana/
      prometheus/
  clusters/
    prod/
      kustomization.yaml (or apps-of-apps)
```

---

## 11) Components: Roles and Base Config

### 11.1 MetalLB (If Used)
- AddressPool from a free LAN range.

### 11.2 Cloudflared
Tunnel with ingress rules:
- `*.omerlevy03.com -> Traefik` (wildcard, protected by Cloudflare Access)
- extra exact routes only where needed (for example `studionsl.com`)

### 11.3 Traefik
- Ingress routes for services.
- If end-to-end TLS:
  - `cert-manager` with Cloudflare `DNS-01` challenge.

---

## 12) Router Integration

On the router:
- DHCP hands out the router's default (ISP) DNS. No custom DNS server.
- DHCP reservations for the server and the Linux PC, so their LAN IPs stay fixed.
- No port forwarding.

---

## 13) High Availability (Later)

- Current: Single node (reasonable for homelab).
- If k3s VM and TrueNAS VM are on the same physical host, hardware is still a single failure domain.
- Upgrade path:
  - 3-node k3s.
  - Dedicated storage host for TrueNAS (or replicated NAS target).

---

## 14) Failure Modes and Recovery

### Cloudflare Outage
- Symptom: all web UIs on `omerlevy03.com` are unreachable. The home network itself keeps working.
- Mitigation:
  - SSH and the k8s API over Tailscale still work.
  - Vaultwarden stays reachable on its `*.ts.net` URL.

### Disk/Storage
- Scheduled TrueNAS snapshots.
- Offsite backup (later): external disk / NAS / cloud sync.

---

## 15) Actionable Execution Checklist

### Phase 0: Prerequisites
- [x] Active domain in Cloudflare.
- [x] Hypervisor resources reserved for two VMs:
  - [x] VM 1: Ubuntu + k3s (compute).
  - [x] VM 2: TrueNAS (storage).
- [x] Admin access through Tailscale.
- [x] TLS strategy decision (Cloudflare-only or end-to-end).

### Phase 1: Cluster Bootstrap
- [x] Install single-node k3s.
- [x] Create namespaces: `infra`, `apps`, `obs`.
- [x] Install/confirm Traefik ingress (if customization is needed).
- [x] Install ArgoCD in `infra`.
- [x] Provision TrueNAS datasets and export method (NFS or iSCSI) for k3s.

Validation:
- [x] `kubectl get nodes` is healthy.
- [x] `kubectl get ns` includes all three namespaces.
- [x] ArgoCD admin access is only through Cloudflare Access.

### Phase 2: Private Access (Cloudflare Access)
- [x] Enable One-time PIN login in Cloudflare Zero Trust.
- [x] Create `homelab-private` (Public hostname `*.omerlevy03.com`, Allow your email).
- [x] Create `public-bypass` for the hosts that must stay public (`www`, `jellyfin`).
- [x] Router back on default (ISP) DNS; AdGuard Home and `*.home.arpa` removed.

Validation:
- [x] Admin hosts redirect to the Access login; bypass hosts open directly.
- [x] No LAN client depends on the server for DNS.
- [x] DNS is not internet-exposed (external scan on port 53 is closed).

### Phase 3: Public Access via Cloudflare Tunnel
- [x] Deploy cloudflared in `infra`.
- [x] Create tunnel + secure token/credentials.
- [x] Configure ingress rules (`nextcloud`, `immich`, etc.).
- [x] Configure matching DNS records in Cloudflare.

Validation:
- [x] Public services are reachable via domain.
- [x] No router port-forwarding exists.

### Phase 4: GitOps + IaC
- [x] Terraform bootstrap for infra Helm releases.
- [x] ArgoCD sync for apps from `homelab-gitops`.
- [x] Manage secrets with SOPS or Sealed Secrets.

Validation:
- [x] `terraform plan` is clean (or only expected delta).
- [x] ArgoCD is Synced/Healthy for core components.

### Phase 5: Observability + Recovery
- [x] Deploy Prometheus + Grafana + Uptime Kuma.
- [x] Configure health checks for the tunnel and ingress.
- [x] Schedule TrueNAS snapshots.
- [x] Run a small restore test (mini game day).

Validation:
- [x] Basic dashboard is available to admin users.
- [x] Alert triggers on Tunnel/Ingress failure.
- [x] Restore test demonstrates acceptable RTO.
