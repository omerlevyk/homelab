# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

### Optional

- [ ] better HomePage front,
  with plugins
  Validation: Homepage shows service widgets with live data (for example Sonarr, Radarr, qBittorrent,
  Jellyfin, Uptime Kuma); the widget API keys come from a Kubernetes Secret, not from git.

### Small tasks

- [ ] Enable the NVIDIA GTX 1060 (`renderD129`) for k3s workloads.
  Validation: NVIDIA driver + container toolkit on homeserver2, the k3s `nvidia` RuntimeClass and the
  device plugin are installed via GitOps, and `nvidia-smi` works inside a test pod (then Tdarr/Jellyfin
  can use NVENC).

### Projects

- [ ] Set up `n8n`.
  Validation: n8n runs from GitOps with its data on a PVC, is behind Cloudflare Access, and one workflow
  (for example a Sonarr/Radarr or Tdarr webhook to Discord) runs end to end; credentials live only in n8n.

## Done

- [x] Re-enter the `opensubtitles.com` login in Bazarr (Settings > Providers).
  Validation: the provider status in Bazarr System > Providers is `Good` (not `AuthenticationError`).

- [x] Install the agent SSH key on homeserver2 (`~/.ssh/homeserver2_ed25519.pub` from the laptop).
  Validation: `ssh -i ~/.ssh/homeserver2_ed25519 homeserver2@<homeserver2>` logs in without a password prompt.

- [x] Set up `Bazarr`.
  with movies and shows
  Validation: Bazarr is connected to Sonarr and Radarr, languages and subtitle providers are set, and one
  movie and one episode get subtitles.

- [x] Set up `Tdarr`.
  Validation: the media libraries are added, transcode plugins are configured, and one test file is
  transcoded and replaced successfully.

- [x] Decommission `ntfy` (replaced by Discord).
  Validation: ntfy is removed from git and the `public-bypass` Access app, and the leftover
  `ntfy` Deployment/Service/Ingress/ConfigMap and `ntfy-data-pvc` are deleted from the `apps` namespace.

- [x] Setup notifications: Discord server (replaced `ntfy`), connected to the media apps and `Uptime Kuma`.
  Validation: each app's test notification arrives in the Discord server; the webhook URLs are stored only
  in each app's settings, not in git.
