# Services

[Homepage](https://homepage.omerlevy03.com) · [Argo CD](https://argocd.omerlevy03.com) · [Grafana](https://grafana.omerlevy03.com) · [Uptime Kuma](https://uptime-kuma.omerlevy03.com)

Everything running on the cluster, as of **27 December 2026**, grouped like
the Homepage dashboard. Click an app name to open it.

[Infrastructure](#infrastructure) · [Applications](#applications) · [Operations](#operations) ·
[Media](#media) · [Cluster components](#cluster-components) · [Planned](#planned)

**Access** column (see [architecture.md](architecture.md#access-model)):

| Value | Meaning |
| --- | --- |
| Login | Behind Cloudflare Access (GitHub login) |
| Public | Open on the internet |
| Tailscale | Only from a Tailscale client |
| Cluster | No browser access; reachable only inside the cluster |

Ports are internal Kubernetes Service ports, not browser ports.

---

## Infrastructure

| Service | Purpose | Access | Port |
| --- | --- | --- | ---: |
| [Argo CD](https://argocd.omerlevy03.com) | Deploy Git changes and inspect sync state | Login | 80, 443 |
| [Personal CV](https://omerlevy03.com) | Online résumé, also on [www.omerlevy03.com](https://www.omerlevy03.com) | Public | 8080 |
| [Studio NSL](https://studionsl.com) | Studio landing page, also on [www.studionsl.com](https://www.studionsl.com) | Public | 8080 |

## Applications

| Service | Purpose | Access | Port |
| --- | --- | --- | ---: |
| [Homepage](https://homepage.omerlevy03.com) | Dashboard for every service | Login | 3000 |
| [Actual Budget](https://actual-budget.omerlevy03.com) | Personal budgets and spending | Login | 5006 |
| [Filedock](https://filedock.omerlevy03.com) | Upload and manage files on the media volume | Login | 8080 |
| [Home Assistant](https://home-assistant.omerlevy03.com) | Smart devices and home automations | Login | 8123 |
| [IT-Tools](https://it-tools.omerlevy03.com) | Developer utilities in the browser | Login | 80 |
| [n8n](https://n8n.omerlevy03.com) | Workflow automation, connected to Ollama | Login | 5678 |
| [Open WebUI](https://open-webui.omerlevy03.com) | Chat with local models, built-in Whisper speech-to-text | Login | 8080 |
| [Paperless-ngx](https://paperless-ngx.omerlevy03.com) | Organize and search scanned documents and PDFs | Login | 8000 |
| [SearXNG](https://searxng.omerlevy03.com) | Private web search; Open WebUI uses `http://searxng.apps.svc:8080/search` | Login | 8080 |
| Ollama | Local model API on the GPU at `http://ollama.apps.svc:11434` | Cluster | 11434 |

## Operations

| Service | Purpose | Access | Port |
| --- | --- | --- | ---: |
| [Vaultwarden](https://homeserver.tail73dbc9.ts.net) | Password vault | Tailscale | 80 |
| [Grafana](https://grafana.omerlevy03.com) | Metrics dashboards | Login | 80 |
| [Uptime Kuma](https://uptime-kuma.omerlevy03.com) | Availability checks and alerts | Login | 3001 |
| AutoKuma | Creates Uptime Kuma monitors from Git | Cluster | — |
| [Traefik](https://traefik.omerlevy03.com/dashboard/) | Routes and backends dashboard | Login | 80, 443 |
| [Prometheus](https://prometheus.omerlevy03.com) | Collect and query metrics | Login | 9090, 8080 |

## Media

How these work together: [media-stack.md](media-stack.md).

| Service | Purpose | Access | Port |
| --- | --- | --- | ---: |
| [Overseerr](https://overseerr.omerlevy03.com) | Request movies and TV shows | Login | 5055 |
| [Radarr](https://radarr.omerlevy03.com) | Manage movies | Login | 7878 |
| [Sonarr](https://sonarr.omerlevy03.com) | Manage TV series | Login | 8989 |
| [Bazarr](https://bazarr.omerlevy03.com) | Subtitles | Login | 6767 |
| [Prowlarr](https://prowlarr.omerlevy03.com) | Indexers for the *arr apps | Login | 9696 |
| [qBittorrent](https://qbittorrent.omerlevy03.com) | Torrent client | Login | 8080, 6881 |
| [Tdarr](https://tdarr.omerlevy03.com) | Transcode and health-check media files | Login | 8265, 8266 |
| [Lidarr](https://lidarr.omerlevy03.com) | Manage music | Login | 8686 |
| [Jellyfin](https://jellyfin.omerlevy03.com) | Stream movies, TV and music | Public | 8096 |

Jellyfin skips the Access login because TV and mobile clients cannot
complete it.

---

## Cluster components

Platform pieces that have no dashboard of their own.

| Namespace | Components | Role |
| --- | --- | --- |
| `infra` | [cloudflared](../gitops/homelab-infra/cloudflared/) | Connects the Cloudflare Tunnel to the cluster |
| `infra` | Argo CD server, repo server, application and ApplicationSet controllers | Render manifests and sync workloads with Git |
| `infra` | Dex, Redis, notifications controller | Identity, caching and notifications for Argo CD |
| `apps` | [Media storage](../gitops/homelab-apps/media-storage/) | Shared volume for downloads and libraries |
| `obs` | [Prometheus Operator](../gitops/homelab-infra/kube-prometheus-stack/) and [CRDs](../gitops/homelab-infra/prometheus-operator-crds/) | Manage monitoring resources |
| `obs` | kube-state-metrics, Node Exporter | Kubernetes object state and host metrics |
| `kube-system` | Traefik, k3s ServiceLB | Route incoming HTTP and HTTPS traffic |
| `kube-system` | CoreDNS, Metrics Server | Service name resolution, CPU and memory usage |
| `kube-system` | Local Path Provisioner | Create persistent volumes on the HDD |
| `kube-system` | [NVIDIA device plugin](../gitops/homelab-infra/nvidia-device-plugin/) | Expose the GPU to pods (Ollama) |
| `default` | Kubernetes API | Cluster management at `kubernetes.default.svc:443` |

---

## Planned

| Service | Category | Purpose |
| --- | --- | --- |
| Authentik | Identity | Single sign-on across apps |
| ZFS | Storage | Manage storage pools and snapshots for the NAS |
| Nextcloud | File sharing | Sync and share files stored on the NAS |
| Audiobookshelf | Media | Stream audiobooks and podcasts |
| Kavita | Media | Organize and read ebooks, comics and manga |
| Immich | Media | Back up and browse photos and videos |
| Velero + Kopia | Backups | Back up Kubernetes resources and persistent volume data, then test recovery |

More ideas are in the [architecture roadmap](architecture.md#roadmap).

## Configuration

- [Application settings](../gitops/values/apps-values.yaml) and [infrastructure settings](../gitops/values/infra-values.yaml) define the GitOps catalog.
- [Shared settings](../gitops/values/global-values.yaml) define domains and namespaces.
- [Architecture](architecture.md) covers Cloudflare DNS, Access, Tailscale and SSH.
