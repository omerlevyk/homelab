# Homelab apps and services

[Homepage](https://homepage.omerlevy03.com) · [Uptime Kuma](https://uptime-kuma.omerlevy03.com) · [Grafana](https://grafana.omerlevy03.com) · [Argo CD](https://argocd.omerlevy03.com)

Cluster inventory as of **22 December 2026**. Click an app name to open it.
Some links require Cloudflare Access. Vaultwarden requires Tailscale.

[Apps](#apps) · [Media](#media) · [Websites](#websites) · [Operations](#operations) · [Infrastructure](#infrastructure) · [Planned services](#planned-services)

Ports below are internal Kubernetes Service ports. Use the links for browser access.

## Apps

| Service | Purpose | Ports |
| --- | --- | ---: |
| [Homepage](https://homepage.omerlevy03.com) | Dashboard and shortcuts | 3000 |
| [Filedock](https://filedock.omerlevy03.com) | Upload and manage files | 8080 |
| [Home Assistant](https://home-assistant.omerlevy03.com) | Control smart devices and run automations | 8123 |
| [Vaultwarden](https://homeserver.tail73dbc9.ts.net) | Password vault over Tailscale | 80 |
| [IT-Tools](https://it-tools.omerlevy03.com) | Browser-based developer utilities | 80 |
| [Actual Budget](https://actual-budget.omerlevy03.com) | Personal budgets and spending | 5006 |
| [n8n](https://n8n.omerlevy03.com) | Automate workflows with the Homelab Ollama connection | 5678 |
| [Open WebUI](https://open-webui.omerlevy03.com) | Chat with local models and transcribe speech with built-in Whisper | 8080 |
| [SearXNG](https://searxng.omerlevy03.com) | Private web search in the browser; Open WebUI uses `http://searxng.apps.svc:8080/search` | 8080 |
| Ollama | Local model API at `http://ollama.apps.svc:11434` (cluster only) | 11434 |

## Media

| Service | Purpose | Ports |
| --- | --- | ---: |
| [Jellyfin](https://jellyfin.omerlevy03.com) | Stream movies, TV shows and music | 8096 |
| [Overseerr](https://overseerr.omerlevy03.com) | Request movies and TV shows | 5055 |
| [Radarr](https://radarr.omerlevy03.com) | Manage movies | 7878 |
| [Sonarr](https://sonarr.omerlevy03.com) | Manage TV series | 8989 |
| [Lidarr](https://lidarr.omerlevy03.com) | Manage music | 8686 |
| [Bazarr](https://bazarr.omerlevy03.com) | Find and download subtitles | 6767 |
| [Prowlarr](https://prowlarr.omerlevy03.com) | Manage indexers for the media apps | 9696 |
| [qBittorrent](https://qbittorrent.omerlevy03.com) | Download torrents | 8080, 6881 |
| [Tdarr](https://tdarr.omerlevy03.com) | Transcode and check media files | 8265, 8266 |

## Websites

| Service | Purpose | Ports |
| --- | --- | ---: |
| [Personal CV](https://omerlevy03.com) | Online résumé at omerlevy03.com and [www.omerlevy03.com](https://www.omerlevy03.com) | 8080 |
| [Studio NSL](https://studionsl.com) | Studio landing page at studionsl.com and [www.studionsl.com](https://www.studionsl.com) | 8080 |

## Operations

| Service | Purpose | Ports |
| --- | --- | ---: |
| [Uptime Kuma](https://uptime-kuma.omerlevy03.com) | Check availability and send alerts | 3001 |
| AutoKuma | Sync monitor definitions from Git into Uptime Kuma | — |
| [Grafana](https://grafana.omerlevy03.com) | Explore metrics and dashboards | 80 |
| [Prometheus](https://prometheus.omerlevy03.com) | Collect and query time series | 9090, 8080 |
| [Argo CD](https://argocd.omerlevy03.com) | Inspect deployments and sync Git changes | 80, 443 |
| [Traefik](https://traefik.omerlevy03.com/dashboard/) | Inspect routes and backends in the dashboard | 80, 443 |

## Infrastructure

| Namespace | Components | Role |
| --- | --- | --- |
| `apps` | [Media storage](../gitops/homelab-apps/media-storage/) | Shared local volume for downloads and libraries |
| `infra` | [cloudflared](../gitops/homelab-infra/cloudflared/) | Connects Cloudflare Tunnel to the cluster |
| `infra` | Argo CD server, repo server, application and ApplicationSet controllers | Render manifests and reconcile workloads with Git |
| `infra` | Dex, Redis, notifications controller | Provide identity integration, caching and notifications for Argo CD |
| `obs` | [Prometheus Operator](../gitops/homelab-infra/kube-prometheus-stack/) and [CRDs](../gitops/homelab-infra/prometheus-operator-crds/) | Manage monitoring resources |
| `obs` | kube-state-metrics and Node Exporter | Report Kubernetes object state and host metrics |
| `kube-system` | Traefik and K3s ServiceLB | Route incoming HTTP and HTTPS traffic |
| `kube-system` | CoreDNS and Metrics Server | Resolve service names and report CPU and memory usage |
| `kube-system` | Local Path Provisioner | Allocate persistent storage on the node |
| `default` | Kubernetes API | Provide cluster management through `kubernetes.default.svc:443` |

## Planned services

These items are still open in the [task list](tasks.md#new-services).

| Service | Category | Purpose |
| --- | --- | --- |
| Authentik | Identity | Provide single sign-on across apps |
| Paperless-ngx | Documents | Organize and search scanned documents and PDFs |
| ZFS | Storage | Manage storage pools and snapshots for the NAS |
| Nextcloud | File sharing | Sync and share files stored on the NAS |
| Audiobookshelf | Media | Stream audiobooks and podcasts |
| Kavita | Media | Organize and read ebooks, comics and manga |
| Immich | Media | Back up and browse photos and videos |
| Velero + Kopia | Backups | Back up Kubernetes resources and persistent volume data, then test recovery |

## Configuration

- [Application settings](../gitops/values/apps-values.yaml) and [infrastructure settings](../gitops/values/infra-values.yaml) define the GitOps catalog.
- [Shared settings](../gitops/values/global-values.yaml) define domains and namespaces.
- [Architecture](architecture.md) covers Cloudflare DNS, Access, Tailscale and SSH.
