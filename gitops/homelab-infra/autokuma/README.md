# AutoKuma

Creates the Uptime Kuma monitors from git. The monitor definitions are in
`templates/configmap-monitors.yaml`, one JSON entry per monitor. The entry name without
`.json` is the AutoKuma ID.

## How it works
- Connects to `http://uptime-kuma.apps.svc.cluster.local:3001` with the Kuma admin login.
- An initContainer copies the ConfigMap's top-level `*.json` files into `/monitors` (emptyDir).
  Mounting the ConfigMap directly makes AutoKuma also read the hidden `..<timestamp>/` copies
  and create every monitor twice.
- Reads `/monitors` on every sync, then creates, updates or deletes monitors to match.
- Keeps its state in a SQLite DB on `autokuma-data-pvc` (`/data`).
- Image `uptime-kuma-v1-*` matches the `louislam/uptime-kuma:1` server. If Kuma is upgraded to v2, switch to the plain tag (e.g. `2.1.0-rc.2`).
- Pinned to `2.1.0-rc.2`: `2.0.0` creates duplicate monitors when it adds many at once (AutoKuma #177).
- Changing an entry name (the AutoKuma ID) deletes the old monitor and creates a new one (history is lost).
  To rename what you see in Kuma, change only the `name` field.

## Bootstrap (manual, once)
1. Open Uptime Kuma and create the admin account.
2. Create the Secret (namespace `apps`, keys `username`, `password`). Do not commit it.
   Put the values in a local file outside the repo (two lines: `username=...`,
   `password=...`) so they never appear on the command line, then:

   ```powershell
   kubectl -n apps create secret generic autokuma-credentials `
     --from-env-file=<path-to-local-file> `
     --dry-run=client -o yaml | kubectl apply -f -
   ```

   Delete the local file afterwards if you do not keep it in a secrets store.

3. Restart the pod if it started before the Secret existed:
   `kubectl -n apps rollout restart deploy/autokuma`

## Adding a monitor
Add an entry to `templates/configmap-monitors.yaml` (use `{{ $apps }}` / `{{ $ns.<key> }}` for the
namespace), push, wait for ArgoCD to sync, then restart the pod
so the initContainer copies the new files: `kubectl -n apps rollout restart deploy/autokuma`.
Use the in-cluster Service URL
(`http://<svc>.<namespace>.svc.cluster.local:<port>`), not `*.omerlevy03.com`
(those return the Cloudflare Access login). Removing an entry deletes the monitor.

## Not monitored
- `vaultwarden`: excluded from the apps catalog (`gitops/clusters/prod/apps-appset.yaml`).
- `tdarr`: `replicas: 0`.
