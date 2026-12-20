# Vaultwarden

Private-only password manager for Tailscale clients.

## Access model
- URL: `https://homeserver.tail73dbc9.ts.net` (Tailscale Serve)
- No Cloudflare hostname: the clients cannot pass the Cloudflare Access login
- Intended client access: Tailscale only

## Security notes
- `SIGNUPS_ALLOWED=false`
- `INVITATIONS_ALLOWED=false`
- Keep this app private-only
- HTTPS is terminated by Tailscale Serve on the host (`tailscale serve --bg --https=443 http://127.0.0.1:80`); this is host config, not GitOps
- To create another account: set `SIGNUPS_ALLOWED` to `"true"`, register, then set it back to `"false"` via GitOps
