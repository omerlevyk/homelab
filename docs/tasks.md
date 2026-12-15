# Homelab Tasks

Date created: 2026-11-28
Owner: Omer
Status rule: check the box only when the validation line under that task is true.

---

## Open

- [ ] Setup Notification server: `ntfy` (one topic per app: `Uptime Kuma`, `Overseerr`, `Home Assistant`, media).
  Validation: the iPhone ntfy app gets an Uptime Kuma down alert and an Overseerr new request in their own
  topics; anonymous access is denied; the tokens are stored only in each app's settings, not in git.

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

# ntfy: does the overseerr user have write access to the overseerr topic?
kubectl -n apps exec deploy/ntfy -- ntfy access overseerr
kubectl -n apps exec deploy/ntfy -- ntfy token list overseerr

# The error Seerr logged during the test
kubectl -n apps logs deploy/overseerr --since=10m | Select-String -Pattern 'ntfy|notif' -CaseSensitive:$false