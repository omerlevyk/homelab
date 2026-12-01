# Documentation

## Active Documents

| Document | Description |
|----------|-------------|
| [architecture.md](architecture.md) | System design, goals, architectural decisions, traffic flows, namespaces, storage, and security model |
| [argocd-operating-model.md](argocd-operating-model.md) | ArgoCD root app, `homelab-apps` / `homelab-infra` ApplicationSets, day-2 operations rules, anti-patterns |
| [hardware.md](hardware.md) | Hardware inventory, storage layout, installation log |
| [media-stack.md](media-stack.md) | Media stack build checklist (qBittorrent, *arr suite, Jellyfin) |
| [tasks.md](tasks.md) | Open homelab tasks with validation lines |

## Component Documents

| Document | Description |
|----------|-------------|
| [../gitops/README.md](../gitops/README.md) | GitOps layout, ArgoCD wiring, and the 2026-12 layout migration plan and findings |
| [../gitops/infra/autokuma/README.md](../gitops/infra/autokuma/README.md) | AutoKuma: Uptime Kuma monitors from git |
| [../gitops/infra/cloudflared/README.md](../gitops/infra/cloudflared/README.md) | Cloudflare Tunnel connector |
| [../gitops/infra/kube-prometheus-stack/README.md](../gitops/infra/kube-prometheus-stack/README.md) | Prometheus and Grafana (`obs` namespace) |
| [../gitops/apps/vaultwarden/README.md](../gitops/apps/vaultwarden/README.md) | Vaultwarden (not deployed) |
| [../terraform/README.md](../terraform/README.md) | Terraform bootstrap: namespaces, ArgoCD, Cloudflare |

Completed and superseded documents (job tracker, AdGuard removal plan, archive) were removed;
they are in the git history (`c9646f8`, `265abfc`).
