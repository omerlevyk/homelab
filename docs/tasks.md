# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

- [ ] Setup Notification server: ( in `Uptime Kuma` and `Overseerr` and other obs).
  Validation: a new request and an approval each send a Telegram message; the bot token is stored only in
  Overseerr settings, not in git.

- [ ] better HomePage front,
  with plugins
  Validation: Homepage shows service widgets with live data (for example Sonarr, Radarr, qBittorrent,
  Jellyfin, Uptime Kuma); the widget API keys come from a Kubernetes Secret, not from git.

- [ ] Set up `Tdarr`.
  Validation: the media libraries are added, transcode plugins are configured, and one test file is
  transcoded and replaced successfully.

- [ ] Set up `Bazarr`.
  with movies and shows
  Validation: Bazarr is connected to Sonarr and Radarr, languages and subtitle providers are set, and one
  movie and one episode get subtitles.

- [ ] make my verion of a file upload and manage (use one-upload as refrence)  Validation: runs as an app in `gitops/homelab-apps/`, private behind Cloudflare Access; upload, list,
  download and delete work; files are on a PVC and survive a pod restart; written from scratch (no
  Elbit `one-upload-ui` code in this repo).
---


## Notes

- Telegram is the alert channel for Uptime Kuma and Overseerr.
- Pending from the AdGuard removal: drop the `dns` namespace from the Terraform state at the next
  `terraform plan` (`terraform apply -refresh-only -var-file=env/prod/terraform.tfvars`).
