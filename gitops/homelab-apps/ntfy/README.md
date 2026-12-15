# ntfy

Push notifications for the homelab, one topic per app. The iPhone uses the ntfy iOS app.

## Access model
- URL: `https://ntfy.<global.domain>`. It is in the Cloudflare Access `public-bypass` app (like
  `jellyfin`), because the iOS app cannot pass the GitHub login.
- ntfy itself is closed: `auth-default-access: deny-all`, no sign-up. Every client needs a user
  or an access token.
- Apps in the cluster publish to `http://ntfy.apps.svc.cluster.local` (no tunnel round trip).
- iOS push: `upstream-base-url: https://ntfy.sh` only relays a "poll" signal through Apple; the
  message text is fetched from this server.
- Users, ACLs and tokens live in `/var/lib/ntfy/user.db` on `ntfy-data-pvc`, not in git.

## Topics
| Topic | Publisher |
|---|---|
| `uptime-kuma` | Uptime Kuma |
| `overseerr` | Overseerr (later: n8n with action buttons) |
| `home-assistant` | Home Assistant |
| `media` | Sonarr, Radarr, Lidarr, Prowlarr, Bazarr |

## Bootstrap (once, after the first sync)
1. Admin user for the phone (prompts for a password; store it in Vaultwarden):
   ```powershell
   kubectl -n apps exec -it deploy/ntfy -- ntfy user add --role=admin omer
   ```
2. One write-only user and token per publisher, for example Uptime Kuma:
   ```powershell
   kubectl -n apps exec -it deploy/ntfy -- ntfy user add uptime-kuma
   kubectl -n apps exec -it deploy/ntfy -- ntfy access uptime-kuma uptime-kuma write-only
   kubectl -n apps exec -it deploy/ntfy -- ntfy token add uptime-kuma
   ```
   Repeat for `overseerr`, `home-assistant` and `media` (one `media` user for all *arr apps).
   Paste each token only into that app's notification settings.
3. Cloudflare dashboard: Zero Trust -> Access -> Applications -> `public-bypass` -> add the
   public hostname `ntfy.<global.domain>`.
   Rollback: remove the hostname; the wildcard `homelab-private` login applies again.
4. iPhone: ntfy app -> Settings -> default server `https://ntfy.<global.domain>`, log in as
   `omer`, then subscribe to each topic.

## Publisher settings (server `http://ntfy.apps.svc.cluster.local`, auth = access token)
- Uptime Kuma: Settings -> Notifications -> ntfy, topic `uptime-kuma`, "Default enabled".
- Sonarr / Radarr / Lidarr / Prowlarr: Settings -> Connect -> ntfy, topic `media`.
- Bazarr: Settings -> Notifications -> Apprise URL `ntfy://<token>@ntfy.apps.svc.cluster.local/media`.
- Home Assistant: the ntfy integration, topic `home-assistant`.
- Overseerr: the ntfy agent if this Seerr version has one; otherwise Webhook with URL
  `http://ntfy.apps.svc.cluster.local/`, Authorization header `Bearer <token>` and payload
  `{"topic": "overseerr", "title": "{{event}}", "message": "{{subject}}: {{message}}"}`.
