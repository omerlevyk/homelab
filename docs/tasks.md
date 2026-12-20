# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

  ### vaultwarden

      - [ ] Configure Tailscale Serve on `homeserver` for private Vaultwarden HTTPS.
        On 2026-12-19, Serve had no configuration and the certificate did not match the hostname.
        Keep Vaultwarden off Cloudflare and wait for HTTPS validation before entering credentials.
        Validation: From a Tailscale client, `https://homeserver.tail73dbc9.ts.net` opens the
        web vault with a trusted certificate and `/alive` succeeds over HTTPS.

      - [ ] Verify Vaultwarden account access after HTTPS works.
        Registration is disabled (`SIGNUPS_ALLOWED=false`). If no account exists, restrict access
        to the intended user, temporarily enable registration, create the account and disable
        registration again via GitOps.
        Validation: New registrations are blocked and the existing account can sign in and sync
        a test item using a Bitwarden client configured with the self-hosted URL above.

- [ ] better HomePage front,
  with plugins
  Validation: Homepage shows service widgets with live data (for example Sonarr, Radarr, qBittorrent,
  Jellyfin, Uptime Kuma); the widget API keys come from a Kubernetes Secret, not from git.
r
- [ ] Enable the NVIDIA GTX 1060 (`renderD129`) for k3s workloads.
  Validation: NVIDIA driver + container toolkit on homeserver2, the k3s `nvidia` RuntimeClass and the
  device plugin are installed via GitOps, and `nvidia-smi` works inside a test pod (then Tdarr/Jellyfin
  can use NVENC).

- [ ] Set up `n8n`.
  Validation: n8n runs from GitOps with its data on a PVC, is behind Cloudflare Access, and one workflow
  (for example a Sonarr/Radarr or Tdarr webhook to Discord) runs end to end; credentials live only in n8n.

## Done

- [x] Enable Vaultwarden in GitOps and verify the deployment (2026-12-19).
  Validation: `vaultwarden.enabled` is true, the deployment in `apps` is 1/1 ready,
  `vaultwarden-data-pvc` is bound (2 GiB) and mounted at `/data`, and the Traefik
  ingress routes HTTP requests to the service with a successful `/alive` response.
