# GitOps

Desired state for the `homeserver` k3s cluster, reconciled by ArgoCD.
See [../docs/argocd-operating-model.md](../docs/argocd-operating-model.md) for ownership and sync-wave rules.

## Current Layout

```text
gitops/
├── README.md
├── app-deployments/                 # Standalone manifests (app-deployments ApplicationSet)
│   ├── bazarr.yaml
│   ├── home-assistant.yaml
│   ├── home-assistant-config-bootstrap.yaml
│   ├── jellyfin.yaml
│   ├── lidarr.yaml
│   ├── overseerr.yaml
│   ├── prowlarr.yaml
│   ├── qbittorrent.yaml
│   ├── radarr.yaml
│   ├── sonarr.yaml
│   └── tdarr.yaml
├── apps/                            # Kustomize-managed applications
│   ├── autokuma/
│   │   ├── README.md
│   │   ├── configmap-monitors.yaml
│   │   ├── deploy.yaml
│   │   ├── kustomization.yaml
│   │   └── pvc-data.yaml
│   ├── cv/
│   │   ├── deploy.yaml
│   │   ├── index.html
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── nginx.conf
│   │   ├── omer-levy-cv.pdf
│   │   └── svc.yaml
│   ├── homepage/
│   │   ├── config/
│   │   │   ├── bookmarks.yaml
│   │   │   ├── custom.css
│   │   │   ├── kubernetes.yaml
│   │   │   ├── services.yaml
│   │   │   ├── settings.yaml
│   │   │   └── widgets.yaml
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── rbac.yaml
│   │   └── svc.yaml
│   ├── landingpage/
│   │   ├── deploy.yaml
│   │   ├── kustomization.yaml
│   │   └── svc.yaml
│   ├── landingpage-public/
│   │   ├── ingress.yaml
│   │   └── kustomization.yaml
│   ├── media-storage/
│   │   ├── kustomization.yaml
│   │   ├── pv-media-local.yaml
│   │   └── pvc-media.yaml
│   ├── ollama/
│   │   ├── deploy.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc.yaml
│   │   └── svc.yaml
│   ├── uptime-kuma/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-data.yaml
│   │   └── svc.yaml
│   └── vaultwarden/
│       ├── README.md
│       ├── deploy.yaml
│       ├── ingress.yaml
│       ├── kustomization.yaml
│       ├── pvc-data.yaml
│       └── svc.yaml
├── charts/                          # Local Helm charts
│   └── app-networking/
│       ├── Chart.yaml
│       └── templates/
│           ├── ingress.yaml
│           ├── pvc.yaml
│           └── service.yaml
├── clusters/                        # Root/bootstrap layer and application catalog
│   └── prod/
│       ├── app-deployments.yaml     # ApplicationSet for app-deployments/
│       ├── app-networking.yaml
│       ├── appset.yaml              # ApplicationSet for apps/, infra/, kube-system/
│       ├── kustomization.yaml
│       └── namespaces.yaml
├── infra/                           # Cluster infrastructure
│   ├── argocd/
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   └── root-application.yaml
│   └── cloudflared/
│       ├── README.md
│       ├── deploy.yaml
│       ├── kustomization.yaml
│       └── podmonitor.yaml
├── kube-system/
│   └── traefik-dashboard/
│       ├── ingressroute.yaml
│       └── kustomization.yaml
├── obs/                             # Observability
│   ├── kube-prometheus-stack/
│   │   ├── README.md
│   │   ├── application.yaml
│   │   └── kustomization.yaml
│   └── prometheus-operator-crds/
│       └── kustomization.yaml
└── values/                          # Shared Helm values
    ├── apps-values.yaml
    ├── global-values.yaml
    └── prod-values.yaml
```

## Planned Layout

```text
gitops/
├── README.md
├── cluster/                         # Root/bootstrap layer and ArgoCD
│   ├── prod/
│   │   ├── appset.yaml
│   │   ├── kustomization.yaml
│   │   └── namespaces.yaml
│   └── argocd/                      # moved from infra/argocd/
│       ├── ingress.yaml
│       ├── kustomization.yaml
│       └── root-application.yaml
├── apps/             # Workloads (merged: apps/ + app-deployments/; charts/ removed)
│   ├── bazarr/
│   │   ├── deploy.yaml
│   │   ├── ingress.yaml
│   │   ├── kustomization.yaml
│   │   ├── pvc-config.yaml
│   │   └── svc.yaml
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
├── infra/                           # Cluster infrastructure (obs/ and kube-system/ removed)
│   ├── autokuma/                    # moved from apps/autokuma/
│   ├── cloudflared/                 # unchanged (already infra/cloudflared/)
│   │   ├── README.md
│   │   ├── deploy.yaml
│   │   ├── kustomization.yaml
│   │   └── podmonitor.yaml
│   ├── kube-prometheus-stack/       # moved from obs/kube-prometheus-stack/
│   ├── prometheus-operator-crds/    # moved from obs/prometheus-operator-crds/
│   ├── traefik-dashboard/           # moved from kube-system/traefik-dashboard/
│   └── uptime-kuma/                 # moved from apps/uptime-kuma/
└── values/                          # Shared Helm values
    ├── global-values.yaml
    ├── infra-values.yaml
    └── apps-values.yaml
```
