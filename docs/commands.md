tailscale version
tailscale status --self --peers=false
tailscale status --json | grep -E '"DNSName"|"CertDomains"' | head -5
tailscale serve status
sudo k3s kubectl -n apps get deploy,svc,ingress vaultwarden
sudo k3s kubectl -n kube-system get svc traefik -o wide
sudo ss -ltnp | grep -E ':(80|443)\s'
sudo iptables -t nat -S | grep -E 'dport (80|443)' | head -20
curl -s -o /dev/null -w 'local-http-alive: %{http_code}\n' -H 'Host: homeserver.tail73dbc9.ts.net' http://127.0.0.1/alive
curl -svk https://homeserver.tail73dbc9.ts.net/alive 2>&1 | grep -E 'subject:|issuer:|^< HTTP'