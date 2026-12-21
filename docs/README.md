# Documentation

## Active Documents

| Document | Description |
|----------|-------------|
| [services.md](services.md) | App links, internal ports and supporting services |
| [architecture.md](architecture.md) | System design, goals, architectural decisions, traffic flows, namespaces, storage, and security model |
| [argocd-operating-model.md](argocd-operating-model.md) | ArgoCD root app, `homelab-apps` / `homelab-infra` ApplicationSets, day-2 operations rules, anti-patterns |
| [hardware.md](hardware.md) | Hardware inventory, storage layout, installation log |
| [media-stack.md](media-stack.md) | Media stack build checklist (qBittorrent, *arr suite, Jellyfin) |
| [tasks.md](tasks.md) | Open homelab tasks with validation lines |

## Component Documents

| Document | Description |
|----------|-------------|
| [../gitops/README.md](../gitops/README.md) | GitOps layout and ArgoCD wiring (migration history in git, `62c3a92`) |
| [../gitops/homelab-infra/autokuma/README.md](../gitops/homelab-infra/autokuma/README.md) | AutoKuma: Uptime Kuma monitors from git |
| [../gitops/homelab-infra/cloudflared/README.md](../gitops/homelab-infra/cloudflared/README.md) | Cloudflare Tunnel connector |
| [../gitops/homelab-infra/kube-prometheus-stack/README.md](../gitops/homelab-infra/kube-prometheus-stack/README.md) | Prometheus and Grafana (`obs` namespace) |
| [../gitops/homelab-apps/vaultwarden/README.md](../gitops/homelab-apps/vaultwarden/README.md) | Vaultwarden |
| [../terraform/README.md](../terraform/README.md) | Terraform bootstrap: namespaces, ArgoCD, Cloudflare |

Completed and superseded documents (job tracker, AdGuard removal plan, archive) were removed;
they are in the git history (`c9646f8`, `265abfc`).
