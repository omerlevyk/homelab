# GitOps

Desired state for the `homeserver` k3s cluster, reconciled by ArgoCD.
See [../docs/argocd-operating-model.md](../docs/argocd-operating-model.md) for ownership and sync-wave rules.

## Layout

```text
gitops/
├── README.md
├── clusters/                        # Root/bootstrap layer and ArgoCD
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

`homelab-root` (`clusters/argocd/root-application.yaml`) syncs `clusters/prod/`, which applies:

```text
homelab-root -> clusters/prod/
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
5. Keep the root path `gitops/clusters/prod` (same as on `main`), so switching `homelab-root`
   between `main` and the branch only changes `targetRevision`.
6. Update `docs/argocd-operating-model.md`, `.github/copilot-instructions.md`, `docs/media-stack.md`,
   `docs/tasks.md` and `infra/autokuma/README.md` to the new paths (`terraform/README.md` is
   still valid: the cloudflared path does not change).

## Migration Plan

Step-by-step plan to move from the old layout (still on `main`) to the Layout above without
recreating any workload, PVC, Service or Ingress. Every phase is one commit; the live switch
happens once, in Phase 10, by pointing `homelab-root` at the branch.

### Status (2026-12-01)

| Phase | Status |
|---|---|
| 0 Preparation | Done on the server (2026-12-01). Reference render skipped: the repo is not on the server |
| 1 Safety commit on `main` | Skipped. PVC/PV `Prune=false,Delete=false` moved to the branch; `preserveResourcesOnDeletion` is on the new ApplicationSets only. Having no `resources-finalizer` was not enough to protect the old ones (see [Post-switch findings](#post-switch-findings-and-recovery-2026-12-01)). |
| 2-8 Repo changes | Done on branch `new-layout` |
| 9 Offline validation | Done offline (renders, stale refs, revisions). The server-side `kubectl diff` was not recorded |
| 10 Live switch | Done 2026-12-01 (Argo UI). 21 apps Synced, routing and UI OK, but the old ApplicationSets' workloads were recreated and 3 dynamic PVCs lost their data (see [Post-switch findings](#post-switch-findings-and-recovery-2026-12-01)). Soak skipped |
| 11 Merge | Merged into `main` (`7082885`). Open: patch `homelab-root` to `main`, delete branch `new-layout` |
| 12 Cleanup | Open |

No `helm` was available, so the per-app Service/Ingress/PVC files were written from the chart
templates and cross-checked against the old `apps-values.yaml` (port, group, description, size,
host). The `kubectl diff` in Phase 9 is the final check.

### Decisions

| Topic | Decision |
|---|---|
| Rollout | Everything on branch `new-layout` (no commit on `main`); test by patching the live `homelab-root` to the branch; merge afterwards. |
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
| `infra/argocd/` | `clusters/argocd/` | `homelab-root` |
| `clusters/prod/` | unchanged (`clusters/prod/`) | `homelab-root` |
| `clusters/prod/appset.yaml`, `app-deployments.yaml`, `app-networking.yaml` | deleted; replaced by `clusters/prod/apps-appset.yaml` + `infra-appset.yaml` | - |
| `values/prod-values.yaml` | deleted | - |
| - | `values/infra-values.yaml` (new, empty) | - |
| `apps/cv`, `homepage`, `landingpage`, `media-storage`, `ollama`, `vaultwarden`, `infra/cloudflared` | unchanged | `homelab-apps` / `homelab-infra` |

### Why nothing gets recreated

> Did not hold on 2026-12-01: the old ApplicationSets had no `preserveResourcesOnDeletion`
> (Phase 1 skipped), so deleting them also deleted their Applications' resources, and the dynamic
> PVs were still `Delete`. See [Post-switch findings](#post-switch-findings-and-recovery-2026-12-01).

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

All commands are bash and run on the server, which has the `homeserver` context but no copy of
the repo. Keep all outputs in a backup folder (`$MIG` below):

```bash
export MIG=~/homelab-migration-$(date +%F)
mkdir -p "$MIG"
```

- [x] Confirm the context: `kubectl config current-context` must print `homeserver`.
- [x] Record the live state:

  ```bash
  kubectl -n infra get applications -o wide > "$MIG/apps-before.txt"
  kubectl -n infra get applicationsets > "$MIG/appsets-before.txt"
  kubectl -n infra get applications,applicationsets -o yaml > "$MIG/argocd-objects-before.yaml"
  kubectl -n apps get deploy,svc,ingress,pvc,cm -o wide > "$MIG/apps-ns-before.txt"
  kubectl get pv -o wide > "$MIG/pv-before.txt"
  kubectl -n apps get pods -o 'custom-columns=NAME:.metadata.name,RESTARTS:.status.containerStatuses[*].restartCount,START:.status.startTime' > "$MIG/pods-before.txt"
  kubectl -n apps get pvc -o 'custom-columns=NAME:.metadata.name,CREATED:.metadata.creationTimestamp,VOLUME:.spec.volumeName' > "$MIG/pvc-before.txt"
  ```

- [x] Expect 23 Applications and 2 ApplicationSets (`prod-apps`, `app-deployments`).
- [x] Check finalizers. Every generated Application must have none:

  ```bash
  kubectl -n infra get applications -o 'custom-columns=NAME:.metadata.name,FINALIZERS:.metadata.finalizers'
  ```

  If any Application from `prod-apps`, `app-deployments` or `app-networking` shows
  `resources-finalizer.argocd.argoproj.io`, stop and remove it first; otherwise its resources
  would be deleted with it:

  ```bash
  kubectl -n infra patch application <name> --type merge -p '{"metadata":{"finalizers":[]}}'
  ```
- [x] Record the ArgoCD version and the tracking method:

  ```bash
  kubectl -n infra get deploy argocd-server -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'
  kubectl -n infra get cm argocd-cm -o jsonpath='{.data.application\.resourceTrackingMethod}{"\n"}'
  ```

  Empty means the default (`label` before v3.0, `annotation` from v3.0). Both work for adoption
  because Application names do not change.
- [x] Confirm vaultwarden is not running: `kubectl -n apps get deploy vaultwarden` must return
  `NotFound`.
- [ ] Set every dynamic PV to `Retain` (live change, needs approval). Static `media-pv` is already
  `Retain`. Not applied before the switch; done afterwards in the recovery steps:

  ```bash
  kubectl get pv -o 'custom-columns=NAME:.metadata.name,CLAIM:.spec.claimRef.name,POLICY:.spec.persistentVolumeReclaimPolicy'
  # for each PV with POLICY=Delete:
  kubectl patch pv <pv-name> --type merge -p '{"spec":{"persistentVolumeReclaimPolicy":"Retain"}}'
  ```

  PVs are not in git, so this causes no drift.
- [x] Back up the stateful data that matters most: Uptime Kuma (`uptime-kuma-data` PVC),
  Home Assistant (`home-assistant-config-pvc`), the `*arr` config PVCs. Find each host path with
  `kubectl get pv <pv> -o jsonpath='{.spec.hostPath.path}{.spec.local.path}'` and `tar` it on
  `homeserver2`.
- [ ] Skipped (the repo is not on the server). The Phase 9 `kubectl diff` replaces it.
  Make the reference render (requires `helm` and the old chart from `main`):

  ```bash
  helm template app-networking gitops/charts/app-networking -f gitops/values/apps-values.yaml --namespace apps > "$MIG/app-networking-render.yaml"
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

  ```bash
  kubectl -n infra get applicationsets prod-apps app-deployments -o 'custom-columns=NAME:.metadata.name,PRESERVE:.spec.syncPolicy.preserveResourcesOnDeletion'
  kubectl -n apps get pvc,svc,ingress -o 'custom-columns=KIND:.kind,NAME:.metadata.name,OPTS:.metadata.annotations.argocd\.argoproj\.io/sync-options'
  ```

  All Applications `Synced/Healthy`, no pod restarts.

### Phase 2 - Branch and revisions

- [x] `git switch -c new-layout` from the Phase 1 commit.
- [x] Use `git mv` for every move in Phases 3-6 (keeps history; check with `git status`).
- [x] Set the 4 existing `targetRevision: main` fields to `new-layout`:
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

  ```bash
  git mv gitops/apps/autokuma gitops/infra/autokuma
  git mv gitops/apps/uptime-kuma gitops/infra/uptime-kuma
  git mv gitops/kube-system/traefik-dashboard gitops/infra/traefik-dashboard
  git mv gitops/obs/kube-prometheus-stack gitops/infra/kube-prometheus-stack
  git mv gitops/obs/prometheus-operator-crds gitops/infra/prometheus-operator-crds
  ```

- [ ] Confirm `gitops/obs/` and `gitops/kube-system/` are gone (`test -e gitops/obs` and
  `test -e gitops/kube-system` both fail).
- [ ] `infra/autokuma` and `infra/uptime-kuma` keep `namespace: apps` in their
  `kustomization.yaml`; AutoKuma's in-cluster URLs (`*.apps/infra/obs.svc.cluster.local`) stay
  valid because no namespace changes.
- [ ] `kube-prometheus-stack/application.yaml` uses inline values and a chart version, no repo path:
  no edit. Its README line about `gitops/infra/cloudflared/podmonitor.yaml` stays valid.
- [ ] Fix `infra/autokuma/README.md` lines 44-45 to the new paths.
- [ ] `kubectl kustomize` each of the 5 moved folders.
- [ ] Commit: `refactor(infra): flatten infra and move observability components`.

### Phase 6 - `clusters/argocd` and the new ApplicationSets

First done as `cluster/`; renamed back to `clusters/` on 2026-12-01 so the root path stays the
same as on `main`.

- [ ] Moves:

  ```bash
  git mv gitops/infra/argocd gitops/clusters/argocd
  git rm gitops/clusters/prod/appset.yaml gitops/clusters/prod/app-deployments.yaml gitops/clusters/prod/app-networking.yaml
  ```

- [ ] `clusters/argocd/root-application.yaml`: `path: gitops/clusters/prod` stays (revision is
  already the branch). `clusters/argocd/kustomization.yaml` needs no change (relative paths).
- [ ] `clusters/prod/kustomization.yaml`:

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
- [ ] `clusters/prod/apps-appset.yaml`:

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
          revision: new-layout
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
          targetRevision: new-layout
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

- [ ] `clusters/prod/infra-appset.yaml`:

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
          targetRevision: new-layout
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
- [ ] `kubectl kustomize gitops/clusters/prod` renders: 3 Namespaces, 6 CRDs, root Application,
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
- [ ] `docs/argocd-operating-model.md`: root -> `clusters/prod`, two ApplicationSets, waves dropped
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

  ```bash
  for d in gitops/apps/*/ gitops/infra/*/; do echo "== $d"; kubectl kustomize "$d" > /dev/null; done
  kubectl kustomize gitops/clusters/prod > /dev/null
  kubectl kustomize gitops/clusters/argocd > /dev/null
  ```

- [ ] Stale references (only the README history may match):

  ```bash
  grep -rnE --include='*.yaml' --include='*.md' --include='*.tf' \
    'gitops/cluster/|app-deployments|charts/app-networking|app-networking|gitops/obs|gitops/kube-system|landingpage-public|prod-apps|apps/autokuma|apps/uptime-kuma|infra/argocd|prod-values' \
    gitops docs .github terraform
  ```

- [x] Revisions: every `targetRevision` / `revision:` is `new-layout`, except
  `kube-prometheus-stack` (`82.10.5`):

  ```bash
  grep -rnE --include='*.yaml' 'targetRevision:|revision:' gitops
  ```

- [ ] Count: `ls -d gitops/apps/*/ | wc -l` = 16 (15 deployed + vaultwarden).
- [ ] Compare against the reference render: for each of the 10 apps, the Service, Ingress and PVC
  in `kubectl kustomize gitops/apps/<app>` equal the Phase 1 render, except the `Prune=false`
  annotation is gone from Service and Ingress.
- [ ] Live checks on the server. The repo is not there, so use a temporary shallow clone of the
  branch (if the repo is private, clone with a read-only GitLab deploy token):

  ```bash
  git clone --depth 1 -b new-layout https://gitlab.com/omerlevyk/homelab.git /tmp/homelab-new-layout
  cd /tmp/homelab-new-layout
  kubectl kustomize gitops/clusters/prod > /dev/null && echo "clusters/prod renders"
  ```

  The server can reach raw.githubusercontent.com, so this also checks the CRD URLs.
- [ ] Live diff (server-side dry run, read-only), from `/tmp/homelab-new-layout`:

  ```bash
  for d in gitops/apps/*/; do [ "$(basename "$d")" = vaultwarden ] && continue; echo "== $d"; kubectl diff -k "$d"; done
  for c in autokuma uptime-kuma cloudflared traefik-dashboard; do echo "== $c"; kubectl diff -k "gitops/infra/$c"; done
  ```

  Allowed diffs: ArgoCD tracking label/annotation, `kubectl.kubernetes.io/last-applied-configuration`,
  and the removed `Prune=false` on Services/Ingresses. Anything in `spec` (ports, selectors,
  hosts, PVC size, `claimName`) is a stop. `kubectl diff` exits `1` when it finds a diff, which
  is not an error. Remove the clone afterwards: `rm -rf /tmp/homelab-new-layout`.
- [x] Push the branch: `git push -u origin new-layout`. Nothing live reads it yet.

### Phase 10 - Live switch (needs approval)

- [ ] Re-run the Phase 0 state commands into `*-pre-switch.txt`.
- [x] Create the patch file and patch the root app (done in the Argo UI on 2026-12-01):

  ```bash
  cat > "$MIG/root-to-branch.yaml" <<'EOF'
  spec:
    source:
      targetRevision: new-layout
      path: gitops/clusters/prod
  EOF
  kubectl -n infra patch application homelab-root --type merge --patch-file "$MIG/root-to-branch.yaml"
  ```

  The path is the same as on `main`; only `targetRevision` changes. Self-heal keeps it, because
  the branch's own `root-application.yaml` has the same values.
- [ ] Watch: `kubectl -n infra get applications,applicationsets -w`.

  Expected sequence:
  1. `homelab-root` syncs the branch: creates `homelab-apps` and `homelab-infra`, prunes
     `prod-apps`, `app-deployments` and `app-networking`.
  2. Applications of the old ApplicationSets are deleted without finalizers; their resources stay.
  3. `homelab-apps` / `homelab-infra` create Applications with the same names and adopt the
     resources. A short "already exists / owned by another ApplicationSet" condition can show
     until the old ApplicationSets are gone; it clears on the next reconcile (retry is set).
     If it lasts more than ~5 minutes, check `kubectl -n infra describe applicationset homelab-apps`.
- [x] Verify (see [Post-switch verification](#post-switch-verification-on-the-server-read-only);
  the PVC and pod checks failed):
  - 21 Applications, all `Synced/Healthy`, no `landingpage-public`, no `app-networking`.
  - `kubectl -n apps get pvc` creation timestamps and volumes equal `pvc-before.txt`.
  - Pod restart counts and start times equal `pods-before.txt` (no rollout).
  - Each `https://<app>.omerlevy03.com` and `https://studionsl.com` answers as before.
  - Homepage shows every tile in the right group (Ingress annotations).
  - Uptime Kuma: all AutoKuma monitors green.
  - Prometheus targets (cloudflared PodMonitor) still up.
- [ ] Soak 24 hours on the branch. Skipped.

**Rollback** (any time before Phase 11):

```bash
cat > "$MIG/rollback-to-main.yaml" <<'EOF'
spec:
  source:
    targetRevision: main
    path: gitops/clusters/prod
EOF
kubectl -n infra patch application homelab-root --type merge --patch-file "$MIG/rollback-to-main.yaml"
```

`main` recreates `prod-apps`, `app-deployments` and `app-networking`, which adopt the
same resources; delete the then-orphaned `landingpage` Ingress by hand.

### Phase 11 - Merge and return to `main`

Order matters: `main` must hold the new layout before `homelab-root` reads it.

- [x] On the branch, set the 4 revision fields back to `main` (`root-application.yaml`, the
  generator `revision` and template `targetRevision` in `apps-appset.yaml`, template
  `targetRevision` in `infra-appset.yaml`). Commit:
  `chore(gitops): point targetRevision back to main`. Do **not** push the branch yet (the live
  root still tracks it and would switch to `main` before the merge).
- [x] `git switch main && git merge --no-ff new-layout && git push origin main`. Done as `7082885`
  (built with `git commit-tree`, because OneDrive locked folders during `git switch`).
- [ ] Patch `homelab-root` back to `main`:

  ```bash
  cat > "$MIG/root-to-main.yaml" <<'EOF'
  spec:
    source:
      targetRevision: main
      path: gitops/clusters/prod
  EOF
  kubectl -n infra patch application homelab-root --type merge --patch-file "$MIG/root-to-main.yaml"
  ```

- [ ] Verify again: 21 Applications on `main`, `Synced/Healthy`, no restarts.
- [ ] Delete the branch locally and on GitLab (needs approval).

### Phase 12 - Cleanup (needs approval)

- [ ] Delete the orphan: `kubectl -n apps delete ingress landingpage-public`.
- [ ] Look for other orphans (objects without ArgoCD tracking):

  ```bash
  kubectl -n apps get deploy,svc,ingress,pvc,cm -o 'custom-columns=KIND:.kind,NAME:.metadata.name,INSTANCE:.metadata.labels.app\.kubernetes\.io/instance,TRACKING:.metadata.annotations.argocd\.argoproj\.io/tracking-id'
  ```

- [ ] Optionally remove the migration-only `Prune=false,Delete=false` from `media-pvc`/`media-pv`
  and the infra PVCs, or keep it as permanent protection (recommended: keep).
- [ ] Keep the PVs on `Retain`.

### Follow-ups (out of scope)

- `latest` image tags on the media apps.
- Missing liveness/readiness probes.
- Privileged Jellyfin container.
- Namespaces owned by both Terraform and `namespaces.yaml`.

### Post-switch verification (on the server, read-only)

Run after `homelab-root` points at `new-layout`. Each step lists the pass condition.

1. Point at the Phase 0 backup folder:

   ```bash
   export MIG=~/homelab-migration-2026-12-01
   ```

2. Root app is on the branch. Expect `new-layout gitops/clusters/prod`:

   ```bash
   kubectl -n infra get application homelab-root -o jsonpath='{.spec.source.targetRevision} {.spec.source.path}{"\n"}'
   ```

3. ApplicationSets. Expect only `homelab-apps` and `homelab-infra`, with no error conditions:

   ```bash
   kubectl -n infra get applicationsets
   kubectl -n infra describe applicationset homelab-apps | tail -n 20
   kubectl -n infra describe applicationset homelab-infra | tail -n 20
   ```

4. Applications. Expect 21, all `Synced` / `Healthy`, every one on `new-layout`, owner
   `homelab-apps`, `homelab-infra` or none (the 2 root-owned apps). The `grep` must print nothing:

   ```bash
   kubectl -n infra get applications --no-headers | wc -l
   kubectl -n infra get applications -o 'custom-columns=NAME:.metadata.name,OWNER:.metadata.ownerReferences[0].name,REV:.spec.source.targetRevision,PATH:.spec.source.path,SYNC:.status.sync.status,HEALTH:.status.health.status'
   kubectl -n infra get applications --no-headers | grep -E 'app-networking|landingpage-public|prod-apps'
   ```

5. Data is safe (most important). Both diffs empty; every PV `Bound` and `Retain`. If
   `pv-before.txt` was saved before the PVs were set to `Retain`, only the RECLAIM POLICY and AGE
   columns may differ:

   ```bash
   diff <(kubectl -n apps get pvc -o 'custom-columns=NAME:.metadata.name,CREATED:.metadata.creationTimestamp,VOLUME:.spec.volumeName') "$MIG/pvc-before.txt"
   diff <(kubectl get pv -o wide) "$MIG/pv-before.txt"
   kubectl get pv -o 'custom-columns=NAME:.metadata.name,CLAIM:.spec.claimRef.name,STATUS:.status.phase,POLICY:.spec.persistentVolumeReclaimPolicy'
   ```

6. No restarts or rollouts. Empty diff (only pods that were already restarting before may differ):

   ```bash
   diff <(kubectl -n apps get pods -o 'custom-columns=NAME:.metadata.name,RESTARTS:.status.containerStatuses[*].restartCount,START:.status.startTime') "$MIG/pods-before.txt"
   ```

7. Workloads are up. Every Deployment `READY 1/1`; the last command prints nothing:

   ```bash
   kubectl -n apps get deploy
   kubectl -n infra get deploy
   kubectl -n kube-system get ingressroute
   kubectl get pods -A --field-selector=status.phase!=Running,status.phase!=Succeeded
   ```

8. New apps adopted the existing objects. Each command prints the app name (e.g. `bazarr`):

   ```bash
   kubectl -n apps get svc bazarr -o jsonpath='{.metadata.labels.app\.kubernetes\.io/instance}{.metadata.annotations.argocd\.argoproj\.io/tracking-id}{"\n"}'
   kubectl -n apps get pvc bazarr-config-pvc -o jsonpath='{.metadata.labels.app\.kubernetes\.io/instance}{.metadata.annotations.argocd\.argoproj\.io/tracking-id}{"\n"}'
   kubectl -n apps get ingress landingpage -o jsonpath='{.metadata.labels.app\.kubernetes\.io/instance}{.metadata.annotations.argocd\.argoproj\.io/tracking-id}{"\n"}'
   ```

9. Ingress and Homepage annotations. All hosts listed, groups right (Media / Applications);
   `landingpage-public` stays listed until Phase 12:

   ```bash
   kubectl -n apps get ingress -o 'custom-columns=NAME:.metadata.name,HOSTS:.spec.rules[*].host,GROUP:.metadata.annotations.gethomepage\.dev/group'
   ```

10. Traefik routes each host (direct to the node, skips Cloudflare Access). Any code except `404`
    or `000` is fine. For `homepage`, `cv` and `uptime-kuma`, use the hosts from step 9:

    ```bash
    curl -s -o /dev/null -w "bazarr %{http_code}\n"         -H "Host: bazarr.omerlevy03.com"         http://127.0.0.1/
    curl -s -o /dev/null -w "home-assistant %{http_code}\n" -H "Host: home-assistant.omerlevy03.com" http://127.0.0.1/
    curl -s -o /dev/null -w "jellyfin %{http_code}\n"       -H "Host: jellyfin.omerlevy03.com"       http://127.0.0.1/
    curl -s -o /dev/null -w "lidarr %{http_code}\n"         -H "Host: lidarr.omerlevy03.com"         http://127.0.0.1/
    curl -s -o /dev/null -w "overseerr %{http_code}\n"      -H "Host: overseerr.omerlevy03.com"      http://127.0.0.1/
    curl -s -o /dev/null -w "prowlarr %{http_code}\n"       -H "Host: prowlarr.omerlevy03.com"       http://127.0.0.1/
    curl -s -o /dev/null -w "qbittorrent %{http_code}\n"    -H "Host: qbittorrent.omerlevy03.com"    http://127.0.0.1/
    curl -s -o /dev/null -w "radarr %{http_code}\n"         -H "Host: radarr.omerlevy03.com"         http://127.0.0.1/
    curl -s -o /dev/null -w "sonarr %{http_code}\n"         -H "Host: sonarr.omerlevy03.com"         http://127.0.0.1/
    curl -s -o /dev/null -w "tdarr %{http_code}\n"          -H "Host: tdarr.omerlevy03.com"          http://127.0.0.1/
    curl -s -o /dev/null -w "argocd %{http_code}\n"         -H "Host: argocd.omerlevy03.com"         http://127.0.0.1/
    curl -s -o /dev/null -w "studionsl %{http_code}\n"      -H "Host: studionsl.com"                 http://127.0.0.1/
    ```

11. Through Cloudflare, end to end. Expect `200` (`302` to the Access login is fine for private
    hosts):

    ```bash
    curl -s -o /dev/null -w "studionsl public %{http_code}\n" https://studionsl.com/
    curl -s -o /dev/null -w "argocd public %{http_code}\n"    https://argocd.omerlevy03.com/
    ```

12. Monitoring. No errors in the AutoKuma logs; Prometheus targets all up, including
    `podMonitor/infra/cloudflared/0`:

    ```bash
    kubectl -n apps logs deploy/autokuma --tail=30
    kubectl -n apps logs deploy/uptime-kuma --tail=30
    kubectl -n obs get pods
    kubectl -n infra get podmonitor
    ```

13. In the browser: Homepage shows all tiles in the right groups; Uptime Kuma monitors are all green.

Pass: step 4 shows 21 apps Synced/Healthy, the step 5 PVC diff and step 6 pods diff are empty, and
step 10 has no `404`. Then soak about 24 hours and continue with Phase 11.

Rollback (only `targetRevision` changes, the path is the same on both branches):

```bash
kubectl -n infra patch application homelab-root --type merge -p '{"spec":{"source":{"targetRevision":"main"}}}'
```

### Post-switch findings and recovery (2026-12-01)

Result of the verification: 21 apps, routing OK, UI OK. But steps 5 and 6 failed:

- Every Deployment of the old `prod-apps` / `app-deployments` children (and `cloudflared`) was
  deleted and recreated at 09:04.
- `uptime-kuma-data-pvc`, `ollama-models` and `autokuma-data-pvc` were recreated with new PVs;
  the old PVs (`Delete` policy) and their data were removed. `media-pvc` / `media-pv` were
  recreated as objects; `media-pv` is static with `Retain`, so the disk should be intact.
- The 10 media config PVCs (old `app-networking`) kept their volumes.
- Cause: Phase 1 was skipped, so the old ApplicationSets had no `preserveResourcesOnDeletion`,
  and the dynamic PVs were never set to `Retain`.

Recovery steps (on the server). Step 1 is a live change; the others are read-only:

1. Set every PV to `Retain`:

   ```bash
   kubectl get pv -o jsonpath='{range .items[?(@.spec.persistentVolumeReclaimPolicy=="Delete")]}{.metadata.name}{"\n"}{end}' | xargs -r -I{} kubectl patch pv {} --type merge -p '{"spec":{"persistentVolumeReclaimPolicy":"Retain"}}'
   kubectl get pv -o 'custom-columns=NAME:.metadata.name,POLICY:.spec.persistentVolumeReclaimPolicy'
   ```

2. Check whether the old local-path folders still exist (default k3s path):

   ```bash
   sudo ls -la /var/lib/rancher/k3s/storage | grep -E '5d86de10|a8b3e3d2|83d149e1'
   ```

3. Check the media data is still there:

   ```bash
   P=$(kubectl get pv media-pv -o jsonpath='{.spec.local.path}{.spec.hostPath.path}'); echo "$P"; sudo du -sh "$P"; sudo ls "$P" | head
   ```

4. Check whether `kube-prometheus-stack` was already `OutOfSync` before the switch:

   ```bash
   grep kube-prometheus-stack "$MIG/apps-before.txt"
   ```

5. Restore Uptime Kuma from the Phase 0 backup on `homeserver2` if its history, notifications or
   status pages are needed. Re-pull the Ollama models.

Phase 11 (root back to `main` after the merge) keeps the ApplicationSet names, so nothing is
deleted. A rollback to the old `main` deletes `homelab-apps` / `homelab-infra`; they have
`preserveResourcesOnDeletion`, so their resources should stay.


