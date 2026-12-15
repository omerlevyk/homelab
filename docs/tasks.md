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





╭─ bash  @homeserver                                                                                   ~ 
208ms ❯kubectl -n apps exec -it deploy/ntfy -- ntfy user add overseerr
kubectl -n apps exec -it deploy/ntfy -- ntfy access uptime-kuma overseerr write-only
kubectl -n apps exec -it deploy/ntfy -- ntfy token add overseerr
user overseerr added with role user
granted write-only access to topic overseerr

user uptime-kuma (role: user, tier: none)
- write-only access to topic uptime-kuma
- write-only access to topic overseerr
token tk_47bkrf6h3qz5856zfij6fhxgpmsc6 created for user overseerr, never expires
╭─ bash  @homeserver                                                                                   ~ 
❯kubectl -n apps exec -it deploy/ntfy -- ntfy access overseerr
user overseerr (role: user, tier: none)
- no topic-specific permissions
╭─ bash  @homeserver                                                                                   ~ 
❯kubectl -n apps logs deploy/overseerr -c overseerr --since=10m
2026-12-15T14:04:00.003Z [debug][Jobs]: Starting scheduled job: Download Sync
2026-12-15T14:05:00.006Z [debug][Jobs]: Starting scheduled job: Download Sync
2026-12-15T14:05:00.008Z [info][Jobs]: Starting scheduled job: Jellyfin Recently Added Scan
2026-12-15T14:05:00.008Z [info][Jellyfin Sync]: Scan starting {"sessionId":"d3b3a919-16d7-47e8-b518-c7c80aafdab4"}
2026-12-15T14:05:00.011Z [info][Jellyfin Sync]: Beginning to process recently added for library: TV shows
2026-12-15T14:05:00.016Z [error][Jellyfin API]: Something went wrong while getting library content from the Jellyfin server: getaddrinfo ENOTFOUND emby.apps.svc.cluster.local {}
2026-12-15T14:05:00.016Z [error][Jellyfin Sync]: Sync interrupted {"errorMessage":""}
2026-12-15T14:06:00.006Z [debug][Jobs]: Starting scheduled job: Download Sync
2026-12-15T14:07:00.008Z [debug][Jobs]: Starting scheduled job: Download Sync
2026-12-15T14:08:00.006Z [debug][Jobs]: Starting scheduled job: Download Sync
2026-12-15T14:09:00.006Z [debug][Jobs]: Starting scheduled job: Download Sync
2026-12-15T14:10:00.006Z [debug][Jobs]: Starting scheduled job: Download Sync
2026-12-15T14:10:00.011Z [info][Jobs]: Starting scheduled job: Jellyfin Recently Added Scan
2026-12-15T14:10:00.011Z [info][Jellyfin Sync]: Scan starting {"sessionId":"688a2fd8-ff2b-41cc-995f-bc8950ea0516"}
2026-12-15T14:10:00.020Z [info][Jellyfin Sync]: Beginning to process recently added for library: TV shows
2026-12-15T14:10:00.030Z [error][Jellyfin API]: Something went wrong while getting library content from the Jellyfin server: getaddrinfo ENOTFOUND emby.apps.svc.cluster.local {}
2026-12-15T14:10:00.031Z [error][Jellyfin Sync]: Sync interrupted {"errorMessage":""}
2026-12-15T14:11:00.008Z [debug][Jobs]: Starting scheduled job: Download Sync
2026-12-15T14:12:00.000Z [debug][Jobs]: Starting scheduled job: Download Sync
2026-12-15T14:12:03.230Z [debug][Notifications]: Sending ntfy notification {"type":"TEST_NOTIFICATION","subject":"Test Notification"}
2026-12-15T14:12:03.241Z [error][Notifications]: Error sending ntfy notification {"type":"TEST_NOTIFICATION","subject":"Test Notification","errorMessage":"Request failed with status code 403","response":{"code":40301,"http":403,"error":"forbidden","link":"https://ntfy.sh/docs/publish/#authentication"}}
2026-12-15T14:13:00.003Z [debug][Jobs]: Starting scheduled job: Download Sync
╭─ bash  @homeserver                                                                                   ~ 
153ms ❯
