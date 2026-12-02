# GitOps

Desired state for the `homeserver` k3s cluster, reconciled by ArgoCD.
See [../docs/argocd-operating-model.md](../docs/argocd-operating-model.md) for ownership and sync-wave rules.

## Layout

```text
gitops/
├── README.md
├── clusters/                        # Root/bootstrap layer and ArgoCD
│   ├── prod/                        # applied by homelab-root
│   │   ├── apps-appset.yaml         # ApplicationSet: one app per apps.<name> in values/apps-values.yaml
│   │   ├── infra-appset.yaml        # ApplicationSet: one app per infra.<name> in values/infra-values.yaml
│   │   ├── kustomization.yaml
│   │   └── namespaces.yaml
│   └── argocd/                      # moved from infra/argocd/
│       ├── ingress.yaml
│       ├── kustomization.yaml
│       └── root-application.yaml
├── homelab-apps/                    # Workloads, one folder per homelab-apps Application
│   ├── bazarr/                      # Helm chart (pilot): values.yaml + templates/
│   │   ├── Chart.yaml
│   │   ├── values.yaml
│   │   └── templates/
│   │       ├── deployment.yaml
│   │       ├── ingress.yaml
│   │       ├── pvc-config.yaml
│   │       └── service.yaml
│   ├── cv/
│   ├── home-assistant/
│   │   ├── config-bootstrap.yaml
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-config.yaml
│   │   └── svc.yaml
│   ├── homepage/
│   ├── jellyfin/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-config.yaml
│   │   └── svc.yaml
│   ├── landingpage/                 # merged: landingpage/ + landingpage-public/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml             # studionsl.com + www.studionsl.com
│   │   ├── kustomization.yaml
│   │   └── svc.yaml
│   ├── lidarr/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-config.yaml
│   │   └── svc.yaml
│   ├── media-storage/
│   ├── ollama/
│   ├── overseerr/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-config.yaml
│   │   └── svc.yaml
│   ├── prowlarr/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-config.yaml
│   │   └── svc.yaml
│   ├── qbittorrent/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-config.yaml
│   │   └── svc.yaml
│   ├── radarr/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-config.yaml
│   │   └── svc.yaml
│   ├── sonarr/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-config.yaml
│   │   └── svc.yaml
│   ├── tdarr/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-data.yaml
│   │   └── svc.yaml
│   └── vaultwarden/
├── homelab-infra/                   # Cluster infrastructure
│   ├── autokuma/                    # moved from apps/autokuma/
│   ├── cloudflared/                 # unchanged (already infra/cloudflared/)
│   │   ├── README.md
│   │   ├── deploy.yaml
│   │   ├── kustomization.yaml
│   │   └── podmonitor.yaml
│   ├── kube-prometheus-stack/       # moved from obs/; root-owned (not in infra-appset)
│   ├── prometheus-operator-crds/    # moved from obs/; root-owned (not in infra-appset)
│   ├── traefik-dashboard/           # moved from kube-system/traefik-dashboard/
│   └── uptime-kuma/                 # moved from apps/uptime-kuma/
└── values/                          # Shared Helm values for chart-based apps
    ├── global-values.yaml           # global.domain, timezone, ingressClassName, namespaces, revisionHistoryLimit
    ├── infra-values.yaml            # infra catalog: infra.<name>.{enabled,namespace,containers}
    └── apps-values.yaml             # linuxserver PUID/PGID/UMASK, media.claimName, apps.<app>.containers images
```

### ArgoCD wiring

`homelab-root` (`clusters/argocd/root-application.yaml`) syncs `clusters/prod/`, which applies:

```text
homelab-root -> clusters/prod/
├── namespaces.yaml
├── ../../homelab-infra/prometheus-operator-crds   # CRDs before anything that uses them
├── ../argocd                                     # ArgoCD self-management (root app + ingress)
├── ../../homelab-infra/kube-prometheus-stack      # Application (Helm chart)
├── apps-appset.yaml   -> one Application per homelab-apps/<name>/   (namespace: apps)
└── infra-appset.yaml  -> one Application per listed component:
                          cloudflared       -> infra
                          traefik-dashboard -> kube-system
                          uptime-kuma       -> apps
                          autokuma          -> apps
```

- Adding an app: create `homelab-apps/<name>/` with a `kustomization.yaml` and add `apps.<name>` with
  `enabled: true` to `values/apps-values.yaml` (that map is the app catalog of `apps-appset.yaml`).
- Helm apps: a folder with `Chart.yaml`, `values.yaml` and `templates/` (see `bazarr`), marked
  `helm: true` in `apps-values.yaml`. The second
  generator in `apps-appset.yaml` renders it with `values/global-values.yaml` then
  `values/apps-values.yaml`; the chart's own `values.yaml` holds only app-specific values. Images
  live in `apps-values.yaml` under `apps.<app>.containers.<container>` (all apps are listed; Kustomize
  apps still use the image in their `deploy.yaml`, keep both in sync). Kustomize apps get
  `global.revisionHistoryLimit` too: both ApplicationSets read `values/global-values.yaml` with a git
  files generator (matrix) and add it as a `kustomize.patches` entry on every Deployment.
  `global.namespaces` maps keys to cluster namespaces: `argocd` is the Application namespace and
  `apps` the apps destination in both ApplicationSets; `infra.<name>.namespace` in
  `infra-values.yaml` is one of its keys (for example `kubeSystem` -> `kube-system`).
  Keep the Deployment selector (`app: <name>`) and PVC names/specs unchanged when converting an app.
- Disabling an app: set `enabled: false` in `apps-values.yaml`. The Application is deleted, but its
  workloads and PVCs keep running (`preserveResourcesOnDeletion: true`); scale or delete them by hand.
- Adding infra: create `homelab-infra/<name>/` and add `infra.<name>` with `enabled: true` and its
  `namespace` (a key of `global.namespaces`) to `values/infra-values.yaml`. `enabled: false` turns it off (workloads stay, as for apps).

## Migration history

The move to this layout was completed on 2026-12-01 (merge `7082885`, cleanup done). The full
plan, the post-switch verification and the findings are in the git history of this file
(`62c3a92`). Lesson learned: before deleting or renaming an ApplicationSet, confirm it has
`preserveResourcesOnDeletion: true` and every PV is `Retain` (see
[../docs/argocd-operating-model.md](../docs/argocd-operating-model.md)).
