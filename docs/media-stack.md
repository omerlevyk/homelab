# Media Stack

Date created: 2026-03-09 · Owner: Omer

A self-hosted, GitOps-managed media pipeline on the single-node k3s cluster
(`homeserver2`). You ask for a movie or a show, and it shows up in Jellyfin
with subtitles, without anyone touching the filesystem.

[Pipeline](#the-pipeline) · [Components](#components) · [Storage](#storage-layout) ·
[Deployment](#how-it-is-deployed) · [Access](#access) · [Open items](#open-items)

---

## The pipeline

```mermaid
flowchart LR
    U([User]) -->|request| O[Overseerr]
    O -->|movie| R[Radarr]
    O -->|TV show| S[Sonarr]
    L[Lidarr] -.->|music| Q
    P[Prowlarr] -->|indexers| R & S & L
    R & S -->|grab| Q[qBittorrent]
    Q -->|downloads/| D[(Shared media volume)]
    R & S & L -->|import: hardlink into library/| D
    B[Bazarr] -->|subtitles| D
    T[Tdarr] -->|transcode / health check| D
    D -->|library/| J[Jellyfin]
    J -->|availability| O
    J -->|stream| U
```

From request to playback:

1. **Request.** The user asks for a title in **Overseerr** (or through the
   Overseerr integration inside Jellyfin). Movies go to Radarr, TV to Sonarr.
2. **Search.** **Prowlarr** manages the indexers once and syncs them to
   Sonarr, Radarr and Lidarr, so each app can search the same sources.
3. **Download.** The *arr app picks a release that matches its quality
   profile and sends it to **qBittorrent** in the right category
   (`movies`, `tv`, `music`). The file lands in `downloads/`.
4. **Import.** When the download completes, the *arr app renames it and moves
   it into `library/`. Both folders live on the same volume, so the move is
   an instant hardlink: no copy, no double disk usage, and seeding continues.
5. **Subtitles.** **Bazarr** watches Sonarr and Radarr and fetches subtitles
   for new items, writing them next to the video file.
6. **Optimise (optional).** **Tdarr** scans the library to transcode or
   health-check files.
7. **Watch.** **Jellyfin** picks up the new files on its scheduled library
   scan and streams them. Overseerr sees the item in Jellyfin and marks the
   request as available.

---

## Components

| Step | App | Role | Port |
| --- | --- | --- | ---: |
| Request | [Overseerr](https://overseerr.omerlevy03.com) | Request and approve movies and TV shows | 5055 |
| Search | [Prowlarr](https://prowlarr.omerlevy03.com) | Indexer manager, synced to the *arr apps | 9696 |
| Manage | [Radarr](https://radarr.omerlevy03.com) | Movies | 7878 |
| Manage | [Sonarr](https://sonarr.omerlevy03.com) | TV series | 8989 |
| Manage | [Lidarr](https://lidarr.omerlevy03.com) | Music | 8686 |
| Download | [qBittorrent](https://qbittorrent.omerlevy03.com) | Torrent client | 8080, 6881 |
| Enrich | [Bazarr](https://bazarr.omerlevy03.com) | Subtitles for Sonarr and Radarr items | 6767 |
| Optimise | [Tdarr](https://tdarr.omerlevy03.com) | Transcoding and file health checks | 8265, 8266 |
| Watch | [Jellyfin](https://jellyfin.omerlevy03.com) | Media server and streaming | 8096 |

All apps run in the `apps` namespace. Ports are the internal Kubernetes
Service ports.

---

## Storage layout

Every media app shares **one** volume: `media-pvc`, bound to the local PV
`media-pv` at `/srv/media` on `homeserver2` (100 Gi,
[media-storage](../gitops/homelab-apps/media-storage/)).

```text
/srv/media
├── downloads/          qBittorrent writes here
│   ├── incomplete/
│   └── complete/
└── library/            the *arr apps import here, Jellyfin reads here
    ├── movies/
    ├── tv/
    └── music/
```

How each app sees that volume:

| App | Mount path | What it uses |
| --- | --- | --- |
| qBittorrent | `/downloads` | `downloads/` only (subPath) |
| Sonarr, Radarr, Lidarr, Bazarr | `/data` | Whole volume |
| Jellyfin | `/media` | Whole volume (libraries point at `library/*`) |
| Tdarr | `/srv/media` | Whole volume |
| Filedock | `/data` | Whole volume (browse and upload files) |
| Prowlarr, Overseerr | — | No media access, config only |

Two rules make imports work:

- **One filesystem.** The *arr apps mount the whole volume, so
  `downloads/` → `library/` is a hardlink instead of a copy.
- **Path mapping.** qBittorrent reports paths as `/downloads/...`. Each
  *arr app has a Remote Path Mapping `/downloads/` → `/data/downloads/`.

All linuxserver containers run as `PUID=1000`, `PGID=1000`, `UMASK=022`
([apps-values.yaml](../gitops/values/apps-values.yaml)), so a file written
by one app is readable and writable by the others. Each app also has its own
config PVC for its database and settings.

---

## How it is deployed

- Each app is a Helm chart under `gitops/homelab-apps/<app>/`, enabled in
  [apps-values.yaml](../gitops/values/apps-values.yaml) and deployed by the
  `apps-appset.yaml` ApplicationSet in ArgoCD.
- Image versions live in `apps-values.yaml`; app-specific settings
  (ports, resources, mounts, Homepage card) live in each app's `values.yaml`.
- Every app sets CPU and memory requests and limits.
- API keys and passwords come from Kubernetes Secrets, never from the repo.
- Every app shows up in the **Media** group on Homepage through
  `gethomepage.dev/*` annotations on its Ingress.

---

## Access

- Browser access goes through Traefik and the Cloudflare Tunnel at
  `*.omerlevy03.com`. See [services.md](services.md) for which links require
  Cloudflare Access.
- No host ports or router port-forwarding are used.
- Uptime Kuma monitors Jellyfin and the key media APIs.

---

## Open items

- [ ] **Lidarr end-to-end.** Lidarr is deployed; confirm it imports a
  completed music download into `library/music`.
- [ ] **Tdarr first run.** Map the libraries and enable a safe,
  non-destructive first plugin stack. Validate on a small sample before
  running it on the whole library.
- [ ] **Roon** (optional, later).
