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
- Add HTTPS before using it as a daily driver from mobile clients
