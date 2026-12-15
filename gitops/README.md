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
├── homelab-apps/                    # Workloads, one Helm chart per homelab-apps Application
│   ├── bazarr/                      # every app: Chart.yaml + values.yaml + templates/
│   │   ├── Chart.yaml
│   │   ├── values.yaml              # app-specific values only (port, mounts, PVC size)
│   │   └── templates/
│   │       ├── deployment.yaml
│   │       ├── ingress.yaml
│   │       ├── pvc-config.yaml
│   │       └── service.yaml
│   ├── cv/                          # files/ (index.html, pdf, nginx.conf) -> ConfigMaps
│   ├── filedock/
│   ├── home-assistant/
│   ├── homepage/                    # config/ -> ConfigMap (services/widgets rendered with tpl)
│   ├── jellyfin/
│   ├── landingpage/                 # hosts from global.domain-nitzan (+ www.)
│   ├── lidarr/
│   ├── media-storage/               # media PV + media.claimName PVC
│   ├── ntfy/                        # push notifications, public-bypass host (see its README)
│   ├── ollama/
│   ├── overseerr/
│   ├── prowlarr/
│   ├── qbittorrent/
│   ├── radarr/
│   ├── sonarr/
│   ├── tdarr/
│   └── vaultwarden/
├── homelab-infra/                   # Cluster infrastructure (infra-appset components are Helm charts)
│   ├── autokuma/                    # templates/configmap-monitors.yaml: monitors (namespaces from global)
│   ├── cloudflared/
│   │   ├── Chart.yaml
│   │   ├── README.md
│   │   └── templates/
│   │       ├── deployment.yaml
│   │       └── podmonitor.yaml
│   ├── kube-prometheus-stack/       # root-owned (not in infra-appset)
│   ├── prometheus-operator-crds/    # root-owned (not in infra-appset)
│   ├── traefik-dashboard/           # IngressRoute, host traefik.<global.domain>
│   └── uptime-kuma/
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

- Adding an app: create a Helm chart `homelab-apps/<name>/` (`Chart.yaml`, `values.yaml`,
  `templates/`; copy `sonarr` for a linuxserver app) and add `apps.<name>` with `enabled: true`,
  `helm: true` and its `containers` images to `values/apps-values.yaml` (that map is the app
  catalog of `apps-appset.yaml`).
- Every app is a Helm chart. The Helm generator in `apps-appset.yaml` renders it with
  `values/global-values.yaml` then `values/apps-values.yaml`; the chart's own `values.yaml` holds
  only app-specific values. Shared values live only in those two files - templates never hardcode
  them: domain/hosts (`global.domain`, `global.domain-nitzan`), `global.timezone`,
  `global.ingressClassName`, `global.revisionHistoryLimit`, the namespace (`.Release.Namespace`),
  `linuxserver.*`, `media.claimName` and images (`apps.<app>.containers.<container>`).
  The Kustomize generator is still in `apps-appset.yaml` (no app uses it now); Kustomize apps get
  `global.revisionHistoryLimit` through a `kustomize.patches` entry on every Deployment.
  `global.namespaces` maps keys to cluster namespaces: `argocd` is the Application namespace and
  `apps` the apps destination in both ApplicationSets; `infra.<name>.namespace` in
  `infra-values.yaml` is one of its keys (for example `kubeSystem` -> `kube-system`).
  Keep the Deployment selector (`app: <name>`) and PVC names/specs unchanged when converting an app.
- Disabling an app: set `enabled: false` in `apps-values.yaml`. The Application is deleted, but its
  workloads and PVCs keep running (`preserveResourcesOnDeletion: true`); scale or delete them by hand.
- Adding infra: create a Helm chart `homelab-infra/<name>/` (`Chart.yaml`, `templates/`) and add
  `infra.<name>` with `enabled: true`, its `namespace` (a key of `global.namespaces`) and its
  `containers` images to `values/infra-values.yaml`. `infra-appset.yaml` renders it with
  `values/global-values.yaml` then `values/infra-values.yaml` (images:
  `infra.<name>.containers.<container>`). `enabled: false` turns it off (workloads stay, as for apps).

## Migration history

The move to this layout was completed on 2026-12-01 (merge `7082885`, cleanup done). The full
plan, the post-switch verification and the findings are in the git history of this file
(`62c3a92`). Lesson learned: before deleting or renaming an ApplicationSet, confirm it has
`preserveResourcesOnDeletion: true` and every PV is `Retain` (see
[../docs/argocd-operating-model.md](../docs/argocd-operating-model.md)).
