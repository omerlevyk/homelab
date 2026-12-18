# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

- [ ] better HomePage front,
  with plugins
  Validation: Homepage shows service widgets with live data (for example Sonarr, Radarr, qBittorrent,
  Jellyfin, Uptime Kuma); the widget API keys come from a Kubernetes Secret, not from git.

- [ ] Enable the NVIDIA GTX 1060 (`renderD129`) for k3s workloads.
  Validation: NVIDIA driver + container toolkit on homeserver2, the k3s `nvidia` RuntimeClass and the
  device plugin are installed via GitOps, and `nvidia-smi` works inside a test pod (then Tdarr/Jellyfin
  can use NVENC).

- [ ] Set up `n8n`.
  Validation: n8n runs from GitOps with its data on a PVC, is behind Cloudflare Access, and one workflow
  (for example a Sonarr/Radarr or Tdarr webhook to Discord) runs end to end; credentials live only in n8n.

## Done
