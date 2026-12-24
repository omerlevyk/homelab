# Documentation

Documentation for the `homeserver` homelab: a single-node k3s cluster that
ArgoCD deploys from this repo, reached through Cloudflare and Tailscale.

## Where to start

| If you want to... | Read |
| --- | --- |
| Open an app or find its port | [services.md](services.md) |
| Understand how the whole system fits together | [architecture.md](architecture.md) |
| Add, change or remove an app in ArgoCD | [argocd-operating-model.md](argocd-operating-model.md) |
| See how a movie request becomes a stream | [media-stack.md](media-stack.md) |
| Check the machine, disks and install history | [hardware.md](hardware.md) |
| See what is still open | [tasks.md](tasks.md) |

## Documents

| Document | Contents |
| --- | --- |
| [services.md](services.md) | Every service grouped like the Homepage dashboard, with link, access type and port |
| [architecture.md](architecture.md) | Diagram, traffic flows, access model, key decisions, namespaces, storage, failure modes, roadmap |
| [argocd-operating-model.md](argocd-operating-model.md) | App-of-apps layout, ownership, catalog, child app policy, day-2 operations, rules |
| [media-stack.md](media-stack.md) | Media pipeline (Overseerr → *arr → qBittorrent → Jellyfin), components, shared storage |
| [hardware.md](hardware.md) | `homeserver2` specs, disk layout, install timeline |
| [tasks.md](tasks.md) | Open homelab tasks with validation lines |

## Component READMEs

| Document | Contents |
| --- | --- |
| [gitops/README.md](../gitops/README.md) | GitOps folder layout and ArgoCD wiring |
| [terraform/README.md](../terraform/README.md) | Terraform bootstrap: namespaces, ArgoCD, Cloudflare routes |
| [cloudflared](../gitops/homelab-infra/cloudflared/README.md) | Cloudflare Tunnel connector and its secret |
| [kube-prometheus-stack](../gitops/homelab-infra/kube-prometheus-stack/README.md) | Prometheus and Grafana (`obs` namespace) |
| [autokuma](../gitops/homelab-infra/autokuma/README.md) | Uptime Kuma monitors from Git |
| [vaultwarden](../gitops/homelab-apps/vaultwarden/README.md) | Vaultwarden over Tailscale |

## History

Finished and superseded documents (job tracker, AdGuard removal plan, original
design, archive) were removed. They are in the git history (`c9646f8`,
`265abfc`).

