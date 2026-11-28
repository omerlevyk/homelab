# Syncthing

Private-only file sync hub for LAN and Tailscale clients.

## Access model
- Web UI: `https://syncthing.omerlevy03.com`, behind the Cloudflare Access login (`homelab-private`)
- Device sync: LAN or Tailscale only (see the sync ports below)

## Storage model
- Config PVC: `syncthing-config-pvc` (`2Gi`, `local-path`)
- Data PVC: `syncthing-data-pvc` (`100Gi`, `local-path`)
- Main synced folder mount inside the container: `/data`

## Networking notes
- Web UI stays private behind Traefik ingress
- Device sync ports are exposed only on the local node via the `LoadBalancer` service:
  - TCP `22000`
  - UDP `22000`
  - UDP `21027`

## First-run notes
- Finish the initial Syncthing web UI setup before pairing devices
- Create a top-level folder under `/data` for each sync set you want to share
- Keep this app private-only
