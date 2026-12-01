# Phase 12 - Cleanup (on the server)

All steps are read-only except the optional deletes in steps 1 and 7.

1. The orphan `landingpage-public` Ingress is gone. Expect `NotFound`:

   ```bash
   kubectl -n apps get ingress landingpage-public
   ```

   If it still exists, delete it (live change):

   ```bash
   kubectl -n apps delete ingress landingpage-public
   ```

2. No old Applications or ApplicationSets. Expect only `homelab-apps` and `homelab-infra`; the
   `grep` prints nothing:

   ```bash
   kubectl -n infra get applicationsets
   kubectl -n infra get applications --no-headers | grep -E 'app-networking|landingpage-public|prod-apps|app-deployments'
   ```

3. Objects without ArgoCD tracking (no instance label and no tracking annotation):

   ```bash
   for ns in apps infra kube-system obs; do
     echo "== $ns"
     kubectl -n "$ns" get deploy,sts,ds,svc,ingress,pvc,cm \
       -o 'custom-columns=KIND:.kind,NAME:.metadata.name,INSTANCE:.metadata.labels.app\.kubernetes\.io/instance,TRACKING:.metadata.annotations.argocd\.argoproj\.io/tracking-id' \
       --no-headers | awk '$3=="<none>" && $4=="<none>"'
   done
   ```

   Expected and fine: `kube-root-ca.crt` in every namespace, the ArgoCD components in `infra`
   (installed by Terraform), and k3s system objects in `kube-system` (traefik, coredns,
   metrics-server, local-path-provisioner). Anything else in `apps` is a real orphan; review it
   before deleting.

4. Leftover IngressRoutes and monitors. Each one belongs to a current app:

   ```bash
   kubectl get ingressroute,podmonitor,servicemonitor -A
   ```

5. PVs. Every PV is `Bound` and `Retain`; this prints only the header:

   ```bash
   kubectl get pv -o 'custom-columns=NAME:.metadata.name,CLAIM:.spec.claimRef.name,STATUS:.status.phase,POLICY:.spec.persistentVolumeReclaimPolicy' | grep -v -E 'Bound +Retain$'
   ```

6. Orphan local-path folders (folders without a matching PV). Folder names start with the PV name,
   so only entries that match no current PV are leftovers; check one before removing it:

   ```bash
   comm -23 <(sudo ls /var/lib/rancher/k3s/storage | sort) <(kubectl get pv -o jsonpath='{range .items[*]}{.metadata.name}{"\n"}{end}' | sort)
   ```

7. Optional, once the backups are no longer needed:

   ```bash
   rm -rf ~/homelab-migration-2026-12-01
   ```
