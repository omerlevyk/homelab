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
│   ├── prod/                        # applied by homelab-root
│   │   ├── apps-appset.yaml         # ApplicationSet: git directory generator on apps/*
│   │   ├── infra-appset.yaml        # ApplicationSet: list generator (name + namespace)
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
│   ├── kube-prometheus-stack/       # moved from obs/; root-owned (not in infra-appset)
│   ├── prometheus-operator-crds/    # moved from obs/; root-owned (not in infra-appset)
│   ├── traefik-dashboard/           # moved from kube-system/traefik-dashboard/
│   └── uptime-kuma/                 # moved from apps/uptime-kuma/
└── values/                          # Shared Helm values
    ├── global-values.yaml
    ├── infra-values.yaml
    └── apps-values.yaml
```

### ArgoCD wiring

`homelab-root` (`cluster/argocd/root-application.yaml`) syncs `cluster/prod/`, which applies:

```text
homelab-root -> cluster/prod/
├── namespaces.yaml
├── ../../infra/prometheus-operator-crds   # CRDs before anything that uses them
├── ../argocd                              # ArgoCD self-management (root app + ingress)
├── ../../infra/kube-prometheus-stack      # Application (Helm chart)
├── apps-appset.yaml   -> one Application per apps/<name>/      (namespace: apps)
└── infra-appset.yaml  -> one Application per listed component:
                          cloudflared       -> infra
                          traefik-dashboard -> kube-system
                          uptime-kuma       -> apps
                          autokuma          -> apps
```

- Adding an app: create `apps/<name>/` with a `kustomization.yaml`. No catalog edit.
- Disabling an app: add an `exclude` entry to the directory generator in `apps-appset.yaml`.
- Adding infra: create `infra/<name>/` and add a `{ name, namespace }` entry to `infra-appset.yaml`.

### Migration notes

1. Protect running workloads first: set `syncPolicy.preserveResourcesOnDeletion: true` on the old
   ApplicationSets (`prod-apps`, `app-deployments`) in a separate commit before removing them.
2. Keep every Application name identical (`bazarr`, `homepage`, ...) so the new ApplicationSets
   adopt existing resources instead of recreating them.
3. Keep PVC names identical (e.g. `bazarr-config-pvc`) and add `Prune=false` to chart-owned PVCs
   before removing the `app-networking` Application.
4. Drop `syncWave` from ApplicationSet templates (generated Applications ignore root sync waves).
   Add `syncPolicy.retry` with backoff so apps that start before a dependency is ready retry.
5. Move `root-application.yaml` and update its `path` in the same commit as the `cluster/prod/` move.
6. Update `docs/argocd-operating-model.md`, `.github/copilot-instructions.md`, `docs/media-stack.md`,
   `docs/tasks.md` and `infra/autokuma/README.md` to the new paths (`terraform/README.md` is
   still valid: the cloudflared path does not change).

## Migration Plan

Step-by-step plan to move from the Current Layout to the Planned Layout without recreating any
workload, PVC, Service or Ingress. Every phase is one commit; the live switch happens once, in
Phase 10, by pointing `homelab-root` at the branch.

### Decisions

| Topic | Decision |
|---|---|
| Rollout | Phase 1 safety commit on `main`; everything else on branch `restructure/gitops-layout`; test by patching the live `homelab-root` to the branch; merge afterwards. |
| ApplicationSet names | New names `homelab-apps` and `homelab-infra`. The old `prod-apps` / `app-deployments` are deleted, not edited in place, so old and new never share a name and rollback to `main` restores the old ones cleanly. |
| Application names | Unchanged (`bazarr`, `homepage`, ...). The new ApplicationSets adopt the live resources. |
| Reference render | `helm template` of `charts/app-networking` with `values/apps-values.yaml` is the source for the new per-app `svc.yaml` / `ingress.yaml` / `pvc-*.yaml` (clean manifests, no server fields). `kubectl diff -k` against the live cluster is the check, not the source. |
| Commits | One commit per phase on the branch, merged with `git merge --no-ff` (no squash), so each phase can be reviewed and reverted on its own. Intermediate branch commits are not deployable; only the Phase 9 head is. |
| vaultwarden | Excluded in `homelab-apps` (not deployed today, stays not deployed). |
| jellyfin | Stays deployed. Today the chart ignores `enabled: false` and `app-deployments` deploys it, so nothing changes. |
| landingpage Ingress | `landingpage-public` Ingress moves into `apps/landingpage/` and is renamed `landingpage`. The orphaned `landingpage-public` Ingress is deleted by hand in Phase 12. |
| Namespaces | `namespaces.yaml` kept as is (double ownership with Terraform is out of scope). |
| Prometheus | `prometheus-operator-crds` and `kube-prometheus-stack` stay owned by `homelab-root`, not by `homelab-infra`. |
| Data safety | PVCs keep `argocd.argoproj.io/sync-options: Prune=false,Delete=false` permanently. Services and Ingresses get it only during the migration. |

### Application count

| | Before | After |
|---|---|---|
| Root-owned | `homelab-root`, `kube-prometheus-stack`, `app-networking` (3) | `homelab-root`, `kube-prometheus-stack` (2) |
| `prod-apps` | cloudflared, media-storage, traefik-dashboard, homepage, landingpage, cv, ollama, landingpage-public, uptime-kuma, autokuma (10) | removed |
| `app-deployments` | bazarr, home-assistant, jellyfin, lidarr, overseerr, prowlarr, qbittorrent, radarr, sonarr, tdarr (10) | removed |
| `homelab-apps` | - | 15 (`apps/*` minus vaultwarden) |
| `homelab-infra` | - | cloudflared, traefik-dashboard, uptime-kuma, autokuma (4) |
| **Total** | **23** | **21** (minus `app-networking`, `landingpage-public`) |

### Path map

| Old path | New path | Live Application owner after |
|---|---|---|
| `app-deployments/<app>.yaml` (10 files) | `apps/<app>/deploy.yaml` | `homelab-apps` |
| `app-deployments/home-assistant-config-bootstrap.yaml` | `apps/home-assistant/config-bootstrap.yaml` | `homelab-apps` |
| `charts/app-networking/` + `values/apps-values.yaml` | `apps/<app>/svc.yaml`, `ingress.yaml`, `pvc-config.yaml` (`pvc-data.yaml` for tdarr) | `homelab-apps` |
| `apps/landingpage-public/ingress.yaml` | `apps/landingpage/ingress.yaml` | `homelab-apps` |
| `apps/autokuma/` | `infra/autokuma/` | `homelab-infra` (namespace `apps`) |
| `apps/uptime-kuma/` | `infra/uptime-kuma/` | `homelab-infra` (namespace `apps`) |
| `kube-system/traefik-dashboard/` | `infra/traefik-dashboard/` | `homelab-infra` (namespace `kube-system`) |
| `obs/kube-prometheus-stack/` | `infra/kube-prometheus-stack/` | `homelab-root` |
| `obs/prometheus-operator-crds/` | `infra/prometheus-operator-crds/` | `homelab-root` |
| `infra/argocd/` | `cluster/argocd/` | `homelab-root` |
| `clusters/prod/` | `cluster/prod/` | `homelab-root` |
| `clusters/prod/appset.yaml`, `app-deployments.yaml`, `app-networking.yaml` | deleted; replaced by `cluster/prod/apps-appset.yaml` + `infra-appset.yaml` | - |
| `values/prod-values.yaml` | deleted | - |
| - | `values/infra-values.yaml` (new, empty) | - |
| `apps/cv`, `homepage`, `landingpage`, `media-storage`, `ollama`, `vaultwarden`, `infra/cloudflared` | unchanged | `homelab-apps` / `homelab-infra` |

### Why nothing gets recreated

- No generated Application has a `resources-finalizer`, so deleting an Application (when an old
  ApplicationSet or `app-networking` is pruned) leaves its resources in the cluster.
  Phase 0 verifies this; `preserveResourcesOnDeletion: true` and `Prune=false,Delete=false` are
  the second and third safety layers.
- The new Applications have the same names, so ArgoCD's tracking label/annotation matches and the
  live objects are adopted instead of recreated.
- Every Deployment file is moved with `git mv` and its content does not change, so no rollout.
- Service, Ingress and PVC names and specs are rendered from the same chart, so the new files
  produce the same objects. PVC specs are immutable, which is why they are copied exactly.

### Phase 0 - Preparation (no repo change)

Keep all outputs in a backup folder outside the repo (`$mig` below).

- [ ] Confirm the context: `kubectl config current-context` must print `homeserver`.
- [ ] Record the live state:

  ```powershell
  kubectl -n infra get applications -o wide > "$mig\apps-before.txt"
  kubectl -n infra get applicationsets > "$mig\appsets-before.txt"
  kubectl -n infra get applications,applicationsets -o yaml > "$mig\argocd-objects-before.yaml"
  kubectl -n apps get deploy,svc,ingress,pvc,cm -o wide > "$mig\apps-ns-before.txt"
  kubectl get pv -o wide > "$mig\pv-before.txt"
  kubectl -n apps get pods -o custom-columns=NAME:.metadata.name,RESTARTS:.status.containerStatuses[*].restartCount,START:.status.startTime > "$mig\pods-before.txt"
  kubectl -n apps get pvc -o custom-columns=NAME:.metadata.name,CREATED:.metadata.creationTimestamp,VOLUME:.spec.volumeName > "$mig\pvc-before.txt"
  ```

- [ ] Expect 23 Applications and 2 ApplicationSets (`prod-apps`, `app-deployments`).
- [ ] Check finalizers. Every generated Application must have none:

  ```powershell
  kubectl -n infra get applications -o custom-columns=NAME:.metadata.name,FINALIZERS:.metadata.finalizers
  ```

  If any Application from `prod-apps`, `app-deployments` or `app-networking` shows
  `resources-finalizer.argocd.argoproj.io`, stop and remove it first with a patch file
  (`metadata.finalizers: []`); otherwise its resources would be deleted with it.
- [ ] Record the ArgoCD version and the tracking method:

  ```powershell
  kubectl -n infra get deploy argocd-server -o jsonpath='{.spec.template.spec.containers[0].image}'
  kubectl -n infra get cm argocd-cm -o jsonpath='{.data.application\.resourceTrackingMethod}'
  ```

  Empty means the default (`label` before v3.0, `annotation` from v3.0). Both work for adoption
  because Application names do not change.
- [ ] Confirm vaultwarden is not running: `kubectl -n apps get deploy vaultwarden` must return
  `NotFound`.
- [ ] Set every dynamic PV to `Retain` (live change, needs approval). Static `media-pv` is already
  `Retain`:

  ```powershell
  kubectl get pv -o custom-columns=NAME:.metadata.name,CLAIM:.spec.claimRef.name,POLICY:.spec.persistentVolumeReclaimPolicy
  # for each PV with POLICY=Delete, using a patch file (PowerShell 5.1 breaks inline JSON):
  # retain.yaml:  spec: { persistentVolumeReclaimPolicy: Retain }
  kubectl patch pv <pv-name> --type merge --patch-file "$mig\retain.yaml"
  ```

  PVs are not in git, so this causes no drift.
- [ ] Back up the stateful data that matters most: Uptime Kuma (`uptime-kuma-data` PVC),
  Home Assistant (`home-assistant-config-pvc`), the `*arr` config PVCs. Find each host path with
  `kubectl get pv <pv> -o jsonpath='{.spec.hostPath.path}{.spec.local.path}'` and `tar` it on
  `homeserver2`.
- [ ] Make the reference render (requires `helm`):

  ```powershell
  helm template app-networking gitops/charts/app-networking -f gitops/values/apps-values.yaml --namespace apps > "$mig\app-networking-render.yaml"
  ```

  Expect 10 Services, 10 Ingresses and 10 PVCs.

### Phase 1 - Safety commit on `main`

Goal: if anything is pruned or deleted during the switch, the live objects stay.

- [ ] `clusters/prod/appset.yaml` (`prod-apps`) and `clusters/prod/app-deployments.yaml`: add

  ```yaml
  spec:
    syncPolicy:
      preserveResourcesOnDeletion: true
  ```

- [ ] `charts/app-networking/templates/pvc.yaml`, `service.yaml`, `ingress.yaml`: add to
  `metadata.annotations` (create the block in `pvc.yaml` and `service.yaml`):

  ```yaml
  argocd.argoproj.io/sync-options: Prune=false,Delete=false
  ```

- [ ] Add the same annotation to `apps/autokuma/pvc-data.yaml`, `apps/uptime-kuma/pvc-data.yaml`,
  `apps/ollama/pvc.yaml`, `apps/media-storage/pvc-media.yaml` and
  `apps/media-storage/pv-media-local.yaml`.
- [ ] `helm template` again and confirm the only diff from the Phase 0 render is the annotation.
- [ ] Commit and push to `main`: `chore(gitops): protect live resources before layout migration`.
- [ ] Verify after sync:

  ```powershell
  kubectl -n infra get applicationsets prod-apps app-deployments -o custom-columns=NAME:.metadata.name,PRESERVE:.spec.syncPolicy.preserveResourcesOnDeletion
  kubectl -n apps get pvc,svc,ingress -o custom-columns=KIND:.kind,NAME:.metadata.name,OPTS:.metadata.annotations.argocd\.argoproj\.io/sync-options
  ```

  All Applications `Synced/Healthy`, no pod restarts.

### Phase 2 - Branch and revisions

- [ ] `git switch -c restructure/gitops-layout` from the Phase 1 commit.
- [ ] Use `git mv` for every move in Phases 3-6 (keeps history; check with `git status`).
- [ ] Set the 4 existing `targetRevision: main` fields to `restructure/gitops-layout`:
  `infra/argocd/root-application.yaml`, `clusters/prod/appset.yaml`,
  `clusters/prod/app-deployments.yaml`, `clusters/prod/app-networking.yaml`.
  `kube-prometheus-stack/application.yaml` keeps its chart version `82.10.5`.
- [ ] Freeze `main` until Phase 11 (no other commits), so the branch is the only change.
- [ ] Commit: `chore(gitops): pin targetRevision to restructure branch`.

### Phase 3 - Convert the 10 media apps

For each app: `bazarr`, `home-assistant`, `jellyfin`, `lidarr`, `overseerr`, `prowlarr`,
`qbittorrent`, `radarr`, `sonarr`, `tdarr`.

- [ ] `git mv gitops/app-deployments/<app>.yaml gitops/apps/<app>/deploy.yaml` (content unchanged).
- [ ] `git mv gitops/app-deployments/home-assistant-config-bootstrap.yaml gitops/apps/home-assistant/config-bootstrap.yaml`.
- [ ] Create `svc.yaml`, `ingress.yaml`, `pvc-config.yaml` (tdarr: `pvc-data.yaml`) by copying the
  matching documents from the Phase 0 render. Drop the chart's `---`/source comments; keep
  `namespace: apps`.
- [ ] Create `kustomization.yaml`, same style as `apps/cv/`:

  ```yaml
  apiVersion: kustomize.config.k8s.io/v1beta1
  kind: Kustomization
  namespace: apps
  resources:
    - deploy.yaml
    - svc.yaml
    - ingress.yaml
    - pvc-config.yaml        # tdarr: pvc-data.yaml
    # home-assistant only:
    # - config-bootstrap.yaml
  ```

Example result for `bazarr` (all others follow the same shape):

```yaml
# svc.yaml
apiVersion: v1
kind: Service
metadata:
  name: bazarr
  namespace: apps
spec:
  type: ClusterIP
  selector:
    app: bazarr
  ports:
    - name: http
      port: 6767
      targetPort: 6767
      protocol: TCP
---
# ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: bazarr
  namespace: apps
  annotations:
    gethomepage.dev/enabled: "true"
    gethomepage.dev/group: Media
    gethomepage.dev/name: Bazarr
    gethomepage.dev/icon: bazarr.png
    gethomepage.dev/description: "Subtitle management"
    gethomepage.dev/href: "https://bazarr.omerlevy03.com"
spec:
  ingressClassName: traefik
  rules:
    - host: bazarr.omerlevy03.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: bazarr
                port:
                  number: 6767
---
# pvc-config.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: bazarr-config-pvc
  namespace: apps
  annotations:
    argocd.argoproj.io/sync-options: Prune=false,Delete=false
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 3Gi
```

Per-app values (must match the render exactly):

| App | Port | Extra ports | Group | Homepage name | Description | PVC | Size | Extra |
|---|---|---|---|---|---|---|---|---|
| bazarr | 6767 | - | Media | Bazarr | Subtitle management | `bazarr-config-pvc` | 3Gi | - |
| home-assistant | 8123 | - | Applications | Home-Assistant | Home automation | `home-assistant-config-pvc` | 5Gi | ConfigMap `home-assistant-bootstrap` |
| jellyfin | 8096 | - | Applications | Jellyfin | Media streaming | `jellyfin-config-pvc` | 10Gi | annotation `gethomepage.dev/pod-selector: "app=jellyfin"` |
| lidarr | 8686 | - | Media | Lidarr | Music management | `lidarr-config-pvc` | 5Gi | - |
| overseerr | 5055 | - | Applications | Overseerr | Media requests | `overseerr-config-pvc` | 2Gi | - |
| prowlarr | 9696 | - | Media | Prowlarr | Indexer management | `prowlarr-config-pvc` | 3Gi | - |
| qbittorrent | 8080 | `bittorrent-tcp` 6881/TCP, `bittorrent-udp` 6881/UDP | Media | Qbittorrent | Torrent client | `qbittorrent-config-pvc` | 5Gi | - |
| radarr | 7878 | - | Media | Radarr | Movie management | `radarr-config-pvc` | 5Gi | - |
| sonarr | 8989 | - | Media | Sonarr | TV management | `sonarr-config-pvc` | 5Gi | - |
| tdarr | 8265 | `server` 8266/TCP | Media | Tdarr | Media transcoding | `tdarr-data-pvc` | 5Gi | file `pvc-data.yaml` |

Rules:

- PVC: keep the name, size and `ReadWriteOnce`; do **not** add `storageClassName` (the live PVC
  got it by defaulting; adding it is fine, changing it is not, so leave it out like the chart).
- Ingress: no `Prune=false` in the new files (normal pruning after the migration).
- Check that every `claimName` in `deploy.yaml` matches the PVC name in the same folder, and that
  `media-pvc` references still point at `apps/media-storage`.
- [ ] `kubectl kustomize gitops/apps/<app>` renders for all 10.
- [ ] Commit: `refactor(apps): convert media apps to per-app kustomize folders`.

### Phase 4 - Merge landingpage

- [ ] `git mv gitops/apps/landingpage-public/ingress.yaml gitops/apps/landingpage/ingress.yaml`.
- [ ] In the moved file, rename `metadata.name: landingpage-public` to `landingpage`. Hosts
  `studionsl.com` and `www.studionsl.com`, backend `landingpage:8080` stay.
- [ ] Add `- ingress.yaml` to `apps/landingpage/kustomization.yaml`.
- [ ] `git rm gitops/apps/landingpage-public/kustomization.yaml` (folder disappears).
- [ ] AutoKuma (`landingpage.apps.svc...`, `https://studionsl.com/`) and Homepage
  (`href: https://studionsl.com`) need no change.
- [ ] `kubectl kustomize gitops/apps/landingpage` renders Deployment + Service + Ingress.
- [ ] Commit: `refactor(apps): merge landingpage-public into landingpage`.

Note: after the switch both Ingresses (`landingpage` and orphan `landingpage-public`) route the
same hosts to the same Service until Phase 12. Traefik handles this without impact.

### Phase 5 - Flatten infra

- [ ] Moves:

  ```powershell
  git mv gitops/apps/autokuma gitops/infra/autokuma
  git mv gitops/apps/uptime-kuma gitops/infra/uptime-kuma
  git mv gitops/kube-system/traefik-dashboard gitops/infra/traefik-dashboard
  git mv gitops/obs/kube-prometheus-stack gitops/infra/kube-prometheus-stack
  git mv gitops/obs/prometheus-operator-crds gitops/infra/prometheus-operator-crds
  ```

- [ ] Confirm `gitops/obs/` and `gitops/kube-system/` are gone (`Test-Path` = `False`).
- [ ] `infra/autokuma` and `infra/uptime-kuma` keep `namespace: apps` in their
  `kustomization.yaml`; AutoKuma's in-cluster URLs (`*.apps/infra/obs.svc.cluster.local`) stay
  valid because no namespace changes.
- [ ] `kube-prometheus-stack/application.yaml` uses inline values and a chart version, no repo path:
  no edit. Its README line about `gitops/infra/cloudflared/podmonitor.yaml` stays valid.
- [ ] Fix `infra/autokuma/README.md` lines 44-45 to the new paths.
- [ ] `kubectl kustomize` each of the 5 moved folders.
- [ ] Commit: `refactor(infra): flatten infra and move observability components`.

### Phase 6 - `cluster/` and the new ApplicationSets

- [ ] Moves:

  ```powershell
  git mv gitops/clusters/prod gitops/cluster/prod
  git mv gitops/infra/argocd gitops/cluster/argocd
  git rm gitops/cluster/prod/appset.yaml gitops/cluster/prod/app-deployments.yaml gitops/cluster/prod/app-networking.yaml
  ```

- [ ] `cluster/argocd/root-application.yaml`: `path: gitops/cluster/prod` (revision is already the
  branch). `cluster/argocd/kustomization.yaml` needs no change (relative paths).
- [ ] `cluster/prod/kustomization.yaml`:

  ```yaml
  apiVersion: kustomize.config.k8s.io/v1beta1
  kind: Kustomization
  resources:
    - namespaces.yaml
    - ../../infra/prometheus-operator-crds
    - ../argocd
    - ../../infra/kube-prometheus-stack
    - apps-appset.yaml
    - infra-appset.yaml
  ```

  ArgoCD applies Namespaces and CRDs before other kinds, so the list order is for readers only.
- [ ] `cluster/prod/apps-appset.yaml`:

  ```yaml
  apiVersion: argoproj.io/v1alpha1
  kind: ApplicationSet
  metadata:
    name: homelab-apps
    namespace: infra
  spec:
    goTemplate: true
    goTemplateOptions: ["missingkey=error"]
    syncPolicy:
      preserveResourcesOnDeletion: true
    generators:
      - git:
          repoURL: https://gitlab.com/omerlevyk/homelab.git
          revision: restructure/gitops-layout
          directories:
            - path: gitops/apps/*
            - path: gitops/apps/vaultwarden
              exclude: true
    template:
      metadata:
        name: '{{ .path.basename }}'
        namespace: infra
      spec:
        project: default
        destination:
          namespace: apps
          server: https://kubernetes.default.svc
        source:
          repoURL: https://gitlab.com/omerlevyk/homelab.git
          targetRevision: restructure/gitops-layout
          path: '{{ .path.path }}'
        syncPolicy:
          automated:
            prune: true
            selfHeal: true
          syncOptions:
            - CreateNamespace=false
          retry:
            limit: 5
            backoff:
              duration: 10s
              factor: 2
              maxDuration: 3m
  ```

- [ ] `cluster/prod/infra-appset.yaml`:

  ```yaml
  apiVersion: argoproj.io/v1alpha1
  kind: ApplicationSet
  metadata:
    name: homelab-infra
    namespace: infra
  spec:
    goTemplate: true
    goTemplateOptions: ["missingkey=error"]
    syncPolicy:
      preserveResourcesOnDeletion: true
    generators:
      - list:
          elements:
            - { name: cloudflared,       namespace: infra }
            - { name: traefik-dashboard, namespace: kube-system }
            - { name: uptime-kuma,       namespace: apps }
            - { name: autokuma,          namespace: apps }
    template:
      metadata:
        name: '{{ .name }}'
        namespace: infra
      spec:
        project: default
        destination:
          namespace: '{{ .namespace }}'
          server: https://kubernetes.default.svc
        source:
          repoURL: https://gitlab.com/omerlevyk/homelab.git
          targetRevision: restructure/gitops-layout
          path: 'gitops/infra/{{ .name }}'
        syncPolicy:
          automated:
            prune: true
            selfHeal: true
          syncOptions:
            - CreateNamespace=false
          retry:
            limit: 5
            backoff:
              duration: 10s
              factor: 2
              maxDuration: 3m
  ```

- [ ] No `sync-wave` annotations in either template.
- [ ] `kubectl kustomize gitops/cluster/prod` renders: 3 Namespaces, 6 CRDs, root Application,
  ArgoCD Ingress, `kube-prometheus-stack` Application, 2 ApplicationSets.
- [ ] Commit: `refactor(cluster): replace catalogs with homelab-apps and homelab-infra appsets`.

### Phase 7 - Remove the chart and clean values

- [ ] `git rm -r gitops/charts` (only `app-networking/` lives there).
- [ ] Confirm `gitops/app-deployments/` is empty and gone after Phase 3.
- [ ] `values/apps-values.yaml`: replace the `apps:` map with an empty document (`{}`); its content
  now lives in the per-app files.
- [ ] `git rm gitops/values/prod-values.yaml` (unused; comments point at old paths).
- [ ] Create `values/infra-values.yaml` with `{}`. `global-values.yaml` stays as is.
- [ ] Commit: `chore(gitops): remove app-networking chart and unused values`.

### Phase 8 - Docs

- [ ] `.github/copilot-instructions.md` lines 12-16, 29-33 and 69: repository map and the "add a
  new app" rules (no catalog edit for apps; list entry in `infra-appset.yaml` for infra; no
  `app-deployments`).
- [ ] `docs/argocd-operating-model.md`: root -> `cluster/prod`, two ApplicationSets, waves dropped
  for generated apps, retry, `preserveResourcesOnDeletion`, root-owned Prometheus.
- [ ] `docs/media-stack.md` line 16 and lines 64-203: paths of the media apps, and replace the
  chart/values description with per-app folders.
- [ ] `docs/tasks.md` lines 15 and 19.
- [ ] `gitops/README.md`: replace "Current Layout" with the new tree, move "Planned Layout" to
  "Layout", keep "ArgoCD wiring", remove "Migration notes" and this plan.
- [ ] `terraform/README.md` line 74: no change (cloudflared path unchanged).
- [ ] Commit: `docs: update paths for new gitops layout`.

### Phase 9 - Offline validation (read-only)

- [ ] Render everything:

  ```powershell
  Get-ChildItem gitops/apps, gitops/infra -Directory | ForEach-Object { "== $($_.Name)"; kubectl kustomize $_.FullName | Out-Null }
  kubectl kustomize gitops/cluster/prod | Out-Null
  kubectl kustomize gitops/cluster/argocd | Out-Null
  ```

- [ ] Stale references (only the README history may match):

  ```powershell
  Get-ChildItem -Recurse -File gitops, docs, .github, terraform -Include *.yaml, *.md, *.tf |
    Select-String -Pattern 'clusters/prod|app-deployments|charts/app-networking|app-networking|gitops/obs|gitops/kube-system|landingpage-public|prod-apps|apps/autokuma|apps/uptime-kuma|infra/argocd|prod-values'
  ```

- [ ] Revisions: every `targetRevision` / `revision:` is `restructure/gitops-layout`, except
  `kube-prometheus-stack` (`82.10.5`):

  ```powershell
  Get-ChildItem -Recurse -File gitops -Include *.yaml | Select-String -Pattern 'targetRevision:|revision:'
  ```

- [ ] Count: `(Get-ChildItem gitops/apps -Directory).Count` = 16 (15 deployed + vaultwarden).
- [ ] Compare against the reference render: for each of the 10 apps, the Service, Ingress and PVC
  in `kubectl kustomize gitops/apps/<app>` equal the Phase 1 render, except the `Prune=false`
  annotation is gone from Service and Ingress.
- [ ] Live diff (server-side dry run, read-only):

  ```powershell
  Get-ChildItem gitops/apps -Directory | Where-Object Name -ne 'vaultwarden' | ForEach-Object { "== $($_.Name)"; kubectl diff -k $_.FullName }
  'autokuma','uptime-kuma','cloudflared','traefik-dashboard' | ForEach-Object { "== $_"; kubectl diff -k "gitops/infra/$_" }
  ```

  Allowed diffs: ArgoCD tracking label/annotation, `kubectl.kubernetes.io/last-applied-configuration`,
  and the removed `Prune=false` on Services/Ingresses. Anything in `spec` (ports, selectors,
  hosts, PVC size, `claimName`) is a stop.
- [ ] Push the branch: `git push -u origin restructure/gitops-layout`. Nothing live reads it yet.

### Phase 10 - Live switch (needs approval)

- [ ] Re-run the Phase 0 state commands into `*-pre-switch.txt`.
- [ ] Create `$mig\root-to-branch.yaml`:

  ```yaml
  spec:
    source:
      targetRevision: restructure/gitops-layout
      path: gitops/cluster/prod
  ```

- [ ] Patch: `kubectl -n infra patch application homelab-root --type merge --patch-file "$mig\root-to-branch.yaml"`.
  Self-heal keeps it, because the branch's own `root-application.yaml` has the same values.
- [ ] Watch: `kubectl -n infra get applications,applicationsets -w`.

  Expected sequence:
  1. `homelab-root` syncs the branch: creates `homelab-apps` and `homelab-infra`, prunes
     `prod-apps`, `app-deployments` and `app-networking`.
  2. Applications of the old ApplicationSets are deleted without finalizers; their resources stay.
  3. `homelab-apps` / `homelab-infra` create Applications with the same names and adopt the
     resources. A short "already exists / owned by another ApplicationSet" condition can show
     until the old ApplicationSets are gone; it clears on the next reconcile (retry is set).
     If it lasts more than ~5 minutes, check `kubectl -n infra describe applicationset homelab-apps`.
- [ ] Verify:
  - 21 Applications, all `Synced/Healthy`, no `landingpage-public`, no `app-networking`.
  - `kubectl -n apps get pvc` creation timestamps and volumes equal `pvc-before.txt`.
  - Pod restart counts and start times equal `pods-before.txt` (no rollout).
  - Each `https://<app>.omerlevy03.com` and `https://studionsl.com` answers as before.
  - Homepage shows every tile in the right group (Ingress annotations).
  - Uptime Kuma: all AutoKuma monitors green.
  - Prometheus targets (cloudflared PodMonitor) still up.
- [ ] Soak 24 hours on the branch.

**Rollback** (any time before Phase 11): create `$mig\root-to-main.yaml` with
`targetRevision: main` and `path: gitops/clusters/prod`, then patch `homelab-root` with it.
`main` (Phase 1) recreates `prod-apps`, `app-deployments` and `app-networking`, which adopt the
same resources; delete the then-orphaned `landingpage` Ingress by hand.

### Phase 11 - Merge and return to `main`

Order matters: `main` must hold the new layout before `homelab-root` reads it.

- [ ] On the branch, set the 4 revision fields back to `main` (`root-application.yaml`, the
  generator `revision` and template `targetRevision` in `apps-appset.yaml`, template
  `targetRevision` in `infra-appset.yaml`). Commit:
  `chore(gitops): point targetRevision back to main`. Do **not** push the branch yet (the live
  root still tracks it and would switch to `main` before the merge).
- [ ] `git switch main; git merge --no-ff restructure/gitops-layout; git push origin main`.
- [ ] Patch `homelab-root` with `$mig\root-to-main.yaml`, now using `path: gitops/cluster/prod`.
- [ ] Verify again: 21 Applications on `main`, `Synced/Healthy`, no restarts.
- [ ] Delete the branch locally and on GitLab (needs approval).

### Phase 12 - Cleanup (needs approval)

- [ ] Delete the orphan: `kubectl -n apps delete ingress landingpage-public`.
- [ ] Look for other orphans (objects without ArgoCD tracking):

  ```powershell
  kubectl -n apps get deploy,svc,ingress,pvc,cm -o custom-columns=KIND:.kind,NAME:.metadata.name,INSTANCE:.metadata.labels.app\.kubernetes\.io/instance,TRACKING:.metadata.annotations.argocd\.argoproj\.io/tracking-id
  ```

- [ ] Optionally remove the migration-only `Prune=false,Delete=false` from `media-pvc`/`media-pv`
  and the infra PVCs, or keep it as permanent protection (recommended: keep).
- [ ] Keep the PVs on `Retain`.

### Follow-ups (out of scope)

- `latest` image tags on the media apps.
- Missing liveness/readiness probes.
- Privileged Jellyfin container.
- Namespaces owned by both Terraform and `namespaces.yaml`.
